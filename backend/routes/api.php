<?php

use App\Http\Controllers\Api\AgendamentoController;
use App\Http\Controllers\Api\AuditoriaController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\CompraController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EstoqueController;
use App\Http\Controllers\Api\FipeController;
use App\Http\Controllers\Api\FornecedorController;
use App\Http\Controllers\Api\LancamentoController;
use App\Http\Controllers\Api\OrcamentoController;
use App\Http\Controllers\Api\OwnerController;
use App\Http\Controllers\Api\ServiceItemController;
use App\Http\Controllers\Api\ServiceOrderController;
use App\Http\Controllers\Api\VehicleController;
use Illuminate\Support\Facades\Route;

// Dashboard
Route::get('dashboard', DashboardController::class);

// Auditoria de clientes
Route::get('auditoria', [AuditoriaController::class, 'index']);
Route::get('auditoria/{id}', [AuditoriaController::class, 'show']);

// Proprietários
Route::apiResource('owners', OwnerController::class);

// Veículos
Route::apiResource('vehicles', VehicleController::class);
Route::get('vehicles/{vehicle}/history', [VehicleController::class, 'history']);

// Ordens de Serviço
Route::apiResource('service-orders', ServiceOrderController::class);
Route::apiResource('service-orders.items', ServiceItemController::class)
    ->only(['store', 'update', 'destroy']);

// Integração FipeX
Route::prefix('fipe')->group(function () {
    Route::get('makes',         [FipeController::class, 'makes']);
    Route::get('models',        [FipeController::class, 'models']);
    Route::get('search',        [FipeController::class, 'search']);
    Route::get('fuels',         [FipeController::class, 'fuels']);
    Route::get('vehicle-types', [FipeController::class, 'vehicleTypes']);
    Route::get('price',         [FipeController::class, 'price']);
});

// Orçamentos
Route::apiResource('orcamentos', OrcamentoController::class);
Route::post('orcamentos/{orcamento}/items',              [OrcamentoController::class, 'addItem']);
Route::delete('orcamentos/{orcamento}/items/{item}',     [OrcamentoController::class, 'removeItem']);
Route::post('orcamentos/{orcamento}/converter',          [OrcamentoController::class, 'converter']);

// Agendamentos
Route::apiResource('agendamentos', AgendamentoController::class);

// Estoque
Route::apiResource('estoque', EstoqueController::class);
Route::post('estoque/{estoque}/movimentar',  [EstoqueController::class, 'movimentar']);
Route::get('estoque/{estoque}/historico',    [EstoqueController::class, 'historico']);

// Financeiro
Route::apiResource('lancamentos', LancamentoController::class);

// Fornecedores
Route::apiResource('fornecedores', FornecedorController::class);

// Compras
Route::apiResource('compras', CompraController::class)->only(['index', 'store', 'show', 'destroy']);

// Catálogo de Peças (parts-catalogs.com)
Route::prefix('catalog')->group(function () {
    Route::get('catalogs',                             [CatalogController::class, 'catalogs']);
    Route::get('car/info',                             [CatalogController::class, 'carInfo']);
    Route::get('cars/vin-validator',                   [CatalogController::class, 'vinValidate']);
    Route::get('prices',                               [CatalogController::class, 'price']);
    Route::get('{catalogId}/models',                   [CatalogController::class, 'models']);
    Route::get('{catalogId}/cars',                     [CatalogController::class, 'cars']);
    Route::get('{catalogId}/cars/{carId}',             [CatalogController::class, 'carDetail']);
    Route::get('{catalogId}/cars-parameters',          [CatalogController::class, 'carParameters']);
    Route::get('{catalogId}/groups',                   [CatalogController::class, 'groups']);
    Route::get('{catalogId}/groups-tree',              [CatalogController::class, 'groupsTree']);
    Route::get('{catalogId}/groups-suggest',           [CatalogController::class, 'groupsSuggest']);
    Route::get('{catalogId}/parts',                    [CatalogController::class, 'parts']);
    Route::get('{catalogId}/schemas',                  [CatalogController::class, 'schemas']);
});
