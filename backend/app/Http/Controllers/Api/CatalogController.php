<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;

class CatalogController extends Controller
{
    private const CACHE_TTL = 86400; // 24h

    private function http(): \Illuminate\Http\Client\PendingRequest
    {
        return Http::timeout(20)
            ->withoutVerifying()
            ->baseUrl(config('services.parts_catalog.url'))
            ->withHeader('Authorization', config('services.parts_catalog.key'))
            ->accept('application/json');
    }

    /** Retorna erro padrão quando a chave não está configurada */
    private function keyMissing(): bool
    {
        return empty(config('services.parts_catalog.key'));
    }

    // ─── Catálogos ────────────────────────────────────────────────────────────

    public function catalogs(Request $request): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $lang = $request->header('Accept-Language', 'en');
        $data = Cache::remember("catalog_catalogs_{$lang}", self::CACHE_TTL, function () use ($lang) {
            return $this->http()
                ->withHeader('Accept-Language', $lang)
                ->get('/catalogs/')
                ->json();
        });

        return response()->json($data);
    }

    // ─── Modelos de um catálogo ───────────────────────────────────────────────

    public function models(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $lang = $request->header('Accept-Language', 'en');
        $data = Cache::remember("catalog_models_{$catalogId}_{$lang}", self::CACHE_TTL, function () use ($catalogId, $lang) {
            return $this->http()
                ->withHeader('Accept-Language', $lang)
                ->get("/catalogs/{$catalogId}/models/")
                ->json();
        });

        return response()->json($data);
    }

    // ─── Veículos de um modelo ────────────────────────────────────────────────

    public function cars(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $params = $request->only(['modelId', 'parameter', 'page']);
        $lang   = $request->header('Accept-Language', 'en');

        $data = $this->http()
            ->withHeader('Accept-Language', $lang)
            ->get("/catalogs/{$catalogId}/cars2/", $params)
            ->json();

        return response()->json($data);
    }

    // ─── Detalhe de um veículo ────────────────────────────────────────────────

    public function carDetail(Request $request, string $catalogId, string $carId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $lang = $request->header('Accept-Language', 'en');
        $data = Cache::remember("catalog_car_{$catalogId}_{$carId}_{$lang}", self::CACHE_TTL, function () use ($catalogId, $carId, $lang, $request) {
            return $this->http()
                ->withHeader('Accept-Language', $lang)
                ->get("/catalogs/{$catalogId}/cars2/{$carId}", $request->only(['criteria']))
                ->json();
        });

        return response()->json($data);
    }

    // ─── Busca por VIN / FRAME ────────────────────────────────────────────────

    public function carInfo(Request $request): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $lang   = $request->header('Accept-Language', 'en');
        $params = $request->only(['q', 'catalogs']);

        $data = $this->http()
            ->withHeader('Accept-Language', $lang)
            ->get('/car/info', $params)
            ->json();

        return response()->json($data);
    }

    // ─── Validar VIN ─────────────────────────────────────────────────────────

    public function vinValidate(Request $request): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $lang = $request->header('Accept-Language', 'en');
        $data = $this->http()
            ->withHeader('Accept-Language', $lang)
            ->get('/cars/vin-validator', $request->only(['vin']))
            ->json();

        return response()->json($data);
    }

    // ─── Filtros de veículos ──────────────────────────────────────────────────

    public function carParameters(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $params = $request->only(['modelId', 'parameter']);
        $lang   = $request->header('Accept-Language', 'en');
        $data   = $this->http()
            ->withHeader('Accept-Language', $lang)
            ->get("/catalogs/{$catalogId}/cars-parameters/", $params)
            ->json();

        return response()->json($data);
    }

    // ─── Grupos de peças ──────────────────────────────────────────────────────

    public function groups(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $params = $request->only(['carId', 'groupId', 'criteria']);
        $lang   = $request->header('Accept-Language', 'en');
        $cacheKey = "catalog_groups_{$catalogId}_" . md5(serialize($params)) . "_{$lang}";

        $data = Cache::remember($cacheKey, self::CACHE_TTL, function () use ($catalogId, $params, $lang) {
            return $this->http()
                ->withHeader('Accept-Language', $lang)
                ->get("/catalogs/{$catalogId}/groups2/", $params)
                ->json();
        });

        return response()->json($data);
    }

    // ─── Árvore de grupos ─────────────────────────────────────────────────────

    public function groupsTree(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $params   = $request->only(['carId', 'criteria', 'cached']);
        $cacheKey = "catalog_groups_tree_{$catalogId}_" . md5(serialize($params));

        $data = Cache::remember($cacheKey, self::CACHE_TTL, function () use ($catalogId, $params) {
            return $this->http()->get("/catalogs/{$catalogId}/groups-tree", $params)->json();
        });

        return response()->json($data);
    }

    // ─── Sugestão de grupos por texto ─────────────────────────────────────────

    public function groupsSuggest(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $lang = $request->header('Accept-Language', 'en');
        $data = $this->http()
            ->withHeader('Accept-Language', $lang)
            ->get("/catalogs/{$catalogId}/groups-suggest", $request->only(['q']))
            ->json();

        return response()->json($data);
    }

    // ─── Peças de um grupo ────────────────────────────────────────────────────

    public function parts(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $params = $request->only(['carId', 'groupId', 'criteria']);
        $lang   = $request->header('Accept-Language', 'en');
        $cacheKey = "catalog_parts_{$catalogId}_" . md5(serialize($params)) . "_{$lang}";

        $data = Cache::remember($cacheKey, self::CACHE_TTL, function () use ($catalogId, $params, $lang) {
            return $this->http()
                ->withHeader('Accept-Language', $lang)
                ->get("/catalogs/{$catalogId}/parts2", $params)
                ->json();
        });

        return response()->json($data);
    }

    // ─── Schemas (diagramas) ──────────────────────────────────────────────────

    public function schemas(Request $request, string $catalogId): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $params   = $request->only(['carId', 'branchId', 'criteria', 'page', 'partNameIds', 'partName']);
        $cacheKey = "catalog_schemas_{$catalogId}_" . md5(serialize($params));

        $data = Cache::remember($cacheKey, self::CACHE_TTL, function () use ($catalogId, $params) {
            return $this->http()->get("/catalogs/{$catalogId}/schemas", $params)->json();
        });

        return response()->json($data);
    }

    // ─── Preço de uma peça (exemplo) ──────────────────────────────────────────

    public function price(Request $request): JsonResponse
    {
        if ($this->keyMissing()) {
            return response()->json(['error' => 'PARTS_CATALOG_KEY não configurada no .env'], 503);
        }

        $data = $this->http()
            ->get('/example/prices', $request->only(['code', 'brand']))
            ->json();

        return response()->json($data);
    }
}
