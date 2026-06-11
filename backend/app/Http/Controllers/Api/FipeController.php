<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;

class FipeController extends Controller
{
    private const BASE_URL = 'https://api.fipex.com.br/v1';
    private const CACHE_TTL = 86400; // 24h em segundos

    public function makes(Request $request): JsonResponse
    {
        $params = $request->only(['page', 'limit', 'search', 'order_by']);
        $cacheKey = 'fipe_makes_' . md5(serialize($params));

        $data = Cache::remember($cacheKey, self::CACHE_TTL, function () use ($params) {
            return Http::timeout(15)
                ->withoutVerifying()
                ->accept('application/json')
                ->get(self::BASE_URL . '/makes', $params)
                ->json();
        });

        return response()->json($data);
    }

    public function models(Request $request): JsonResponse
    {
        $params = $request->only(['page', 'limit', 'search', 'order_by']);
        $cacheKey = 'fipe_models_' . md5(serialize($params));

        $data = Cache::remember($cacheKey, self::CACHE_TTL, function () use ($params) {
            return Http::timeout(15)
                ->withoutVerifying()
                ->accept('application/json')
                ->get(self::BASE_URL . '/models', $params)
                ->json();
        });

        return response()->json($data);
    }

    public function search(Request $request): JsonResponse
    {
        $params = $request->only(['page', 'limit', 'q', 'order_by']);
        // Não cacheia busca pois é dinâmica
        $data = Http::timeout(15)
            ->withoutVerifying()
            ->accept('application/json')
            ->get(self::BASE_URL . '/search', $params)
            ->json();

        return response()->json($data);
    }

    public function fuels(): JsonResponse
    {
        $data = Cache::remember('fipe_fuels', self::CACHE_TTL, function () {
            return Http::timeout(15)
                ->withoutVerifying()
                ->accept('application/json')
                ->get(self::BASE_URL . '/fuels')
                ->json();
        });

        return response()->json($data);
    }

    public function vehicleTypes(): JsonResponse
    {
        $data = Cache::remember('fipe_vehicle_types', self::CACHE_TTL, function () {
            return Http::timeout(15)
                ->withoutVerifying()
                ->accept('application/json')
                ->get(self::BASE_URL . '/vehicle-types')
                ->json();
        });

        return response()->json($data);
    }

    public function price(Request $request): JsonResponse
    {
        $params = $request->only(['model_id', 'fuel_id', 'model_slug', 'fuel_slug', 'ref_date']);
        $cacheKey = 'fipe_price_' . md5(serialize($params));

        $data = Cache::remember($cacheKey, 3600, function () use ($params) {
            return Http::timeout(15)
                ->withoutVerifying()
                ->accept('application/json')
                ->get(self::BASE_URL . '/prices', $params)
                ->json();
        });

        return response()->json($data);
    }
}
