# Validación de la lógica de calculations.ts en PowerShell.
# Replica exactamente las fórmulas para verificar el caso de prueba
# de Ramón Falcón 1650 antes de tener Node instalado.

$factorSemi = @{
    'No aplica'   = 0.0
    'Balcón'      = 0.33
    'Patio semi'  = 0.50
    'Patio desc.' = 0.20
}

function SupHom($supTotal, $supCubierta, $tipoSemi) {
    $semi = [Math]::Max(0, $supTotal - $supCubierta)
    return $semi * $factorSemi[$tipoSemi] + $supCubierta
}

function UsdM2($precio, $supTotal, $supCubierta, $tipoSemi, $cocheraVal = 0) {
    $sh = SupHom $supTotal $supCubierta $tipoSemi
    if ($sh -le 0) { return 0 }
    return ($precio - $cocheraVal) / $sh
}

function Mediana($values) {
    $v = ($values | Where-Object { $_ -gt 0 } | Sort-Object)
    $n = $v.Count
    if ($n -eq 0) { return 0 }
    if ($n % 2 -eq 1) { return $v[($n - 1) / 2] }
    return ($v[$n / 2 - 1] + $v[$n / 2]) / 2
}

function Round100($v) { return [Math]::Round($v / 100) * 100 }

function Escala($med) {
    return @(-500, -300, -100, 100, 300, 500) | ForEach-Object { Round100($med + $_) }
}

function Approx($label, $got, $want, $tol = 0.01) {
    $ok = [Math]::Abs($got - $want) / [Math]::Max([Math]::Abs($want), 1) -le $tol
    if ($ok) { Write-Host "  OK   $label : $($got.ToString('F4'))  (esperado $want)" -ForegroundColor Green; return $true }
    Write-Host "  FAIL $label : $($got.ToString('F4'))  (esperado $want)" -ForegroundColor Red
    return $false
}

function Eq($label, $got, $want) {
    $gotStr = ($got | ForEach-Object { $_.ToString() }) -join ', '
    $wantStr = ($want | ForEach-Object { $_.ToString() }) -join ', '
    if ($gotStr -eq $wantStr) { Write-Host "  OK   $label : [$gotStr]" -ForegroundColor Green; return $true }
    Write-Host "  FAIL $label : [$gotStr]  (esperado [$wantStr])" -ForegroundColor Red
    return $false
}

$script:pass = 0; $script:fail = 0
function Check($result) { if ($result) { $script:pass++ } else { $script:fail++ } }

Write-Host ""
Write-Host "=== Caso de prueba: Ramón Falcón 1650 ===" -ForegroundColor Cyan
Write-Host ""

# Inmueble
$inmuebleSupHom = SupHom 39.57 33.6 'Balcón'
Check (Approx 'Sup.Hom inmueble' $inmuebleSupHom 35.57 0.001)

# Comparables
$comps = @(
    @{ id = 1; precio = 69000; supTotal = 39; supCubierta = 38; tipo = 'Balcón';      esperaSupHom = 38.33; esperaUsdM2 = 1800 },
    @{ id = 2; precio = 69000; supTotal = 37; supCubierta = 37; tipo = 'No aplica';   esperaSupHom = 37.00; esperaUsdM2 = 1865 },
    @{ id = 3; precio = 80000; supTotal = 43; supCubierta = 39; tipo = 'Balcón';      esperaSupHom = 40.32; esperaUsdM2 = 1984 },
    @{ id = 4; precio = 70000; supTotal = 36; supCubierta = 35; tipo = 'Patio desc.'; esperaSupHom = 35.20; esperaUsdM2 = 1989 },
    @{ id = 5; precio = 83500; supTotal = 40; supCubierta = 40; tipo = 'No aplica';   esperaSupHom = 40.00; esperaUsdM2 = 2088 },
    @{ id = 6; precio = 85000; supTotal = 40; supCubierta = 40; tipo = 'No aplica';   esperaSupHom = 40.00; esperaUsdM2 = 2125 },
    @{ id = 7; precio = 79000; supTotal = 38; supCubierta = 36; tipo = 'Balcón';      esperaSupHom = 36.66; esperaUsdM2 = 2155 },
    @{ id = 8; precio = 90000; supTotal = 36; supCubierta = 36; tipo = 'No aplica';   esperaSupHom = 36.00; esperaUsdM2 = 2500 }
)

Write-Host ""
Write-Host "Sup.Hom y USD/m² por comparable:" -ForegroundColor Yellow
$usdM2Values = @()
foreach ($c in $comps) {
    $sh = SupHom $c.supTotal $c.supCubierta $c.tipo
    $u = UsdM2 $c.precio $c.supTotal $c.supCubierta $c.tipo
    Check (Approx "  #$($c.id) Sup.Hom" $sh $c.esperaSupHom 0.003)
    Check (Approx "  #$($c.id) USD/m²" $u $c.esperaUsdM2 0.003)
    $usdM2Values += $u
}

Write-Host ""
Write-Host "Métricas del set:" -ForegroundColor Yellow
$med = Mediana $usdM2Values
Check (Approx 'Mediana del mercado' $med 2036 0.005)
Check (Approx 'Mín USD/m²' ([double]($usdM2Values | Measure-Object -Minimum).Minimum) 1800 0.005)
Check (Approx 'Máx USD/m²' ([double]($usdM2Values | Measure-Object -Maximum).Maximum) 2500 0.005)

Write-Host ""
Write-Host "Escala (6 ticks USD/m²):" -ForegroundColor Yellow
$escala = Escala $med
Check (Eq 'Escala' $escala @(1500, 1700, 1900, 2100, 2300, 2500))

Write-Host ""
Write-Host "Distribución por rangos de 200 USD/m²:" -ForegroundColor Yellow
$min = [double]($usdM2Values | Measure-Object -Minimum).Minimum
$start = [Math]::Floor($min / 200) * 200
$buckets = @()
for ($i = 0; $i -lt 4; $i++) {
    $lo = $start + $i * 200
    $hi = $lo + 200
    if ($i -eq 3) {
        $c = ($usdM2Values | Where-Object { $_ -gt $start + 600 }).Count
    } elseif ($i -eq 0) {
        $c = ($usdM2Values | Where-Object { $_ -le $hi }).Count
    } else {
        $c = ($usdM2Values | Where-Object { $_ -gt $lo -and $_ -le $hi }).Count
    }
    $buckets += $c
}
Check (Eq 'Buckets (4 / 3 / 0 / 1)' $buckets @(4, 3, 0, 1))

Write-Host ""
Write-Host "Precio sugerido por defecto (tick 4 / idx 3):" -ForegroundColor Yellow
$usdSug = $escala[3]
$precioSug = $usdSug * $inmuebleSupHom
$precioCierre = $precioSug * (1 - 0.09)
Check (Approx 'USD/m² sugerido' ([double]$usdSug) 2100 0.001)
Check (Approx 'Precio publicación sugerido' $precioSug 74700 0.005)
Check (Approx 'Precio cierre (9% brecha)' $precioCierre 67977 0.005)

Write-Host ""
$total = $script:pass + $script:fail
Write-Host "=== Resultado: $($script:pass) / $total pasaron ===" -ForegroundColor $(if ($script:fail -eq 0) { 'Green' } else { 'Red' })
if ($script:fail -gt 0) { exit 1 }
