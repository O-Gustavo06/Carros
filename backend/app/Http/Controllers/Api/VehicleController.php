<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VehicleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Vehicle::with('owner');

        if ($request->filled('plate')) {
            $plate = strtoupper(str_replace('-', '', $request->string('plate')));
            $query->where('plate', $plate);
        }

        if ($request->filled('owner_id')) {
            $query->where('owner_id', $request->integer('owner_id'));
        }

        return response()->json($query->orderBy('plate')->paginate(15));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'owner_id'      => 'required|exists:owners,id',
            'plate'         => 'required|string|max:10|unique:vehicles,plate',
            'brand'         => 'required|string|max:100',
            'model'         => 'required|string|max:100',
            'year'          => 'required|integer|min:1950|max:' . (date('Y') + 1),
            'fuel'          => 'required|in:Gasolina,Etanol,Flex,Diesel,GNV,Elétrico,Híbrido',
            'mileage'       => 'required|integer|min:0',
            'fipe_code'     => 'nullable|string|max:20',
            'fipe_model_id' => 'nullable|string|max:50',
            'fipe_price'    => 'nullable|numeric|min:0',
            'fipe_ref_date' => 'nullable|date',
            'notes'         => 'nullable|string',
        ]);

        $data['plate'] = strtoupper(str_replace('-', '', $data['plate']));
        $vehicle = Vehicle::create($data);

        return response()->json($vehicle->load('owner'), 201);
    }

    public function show(Vehicle $vehicle): JsonResponse
    {
        return response()->json(
            $vehicle->load(['owner', 'serviceOrders' => function ($q) {
                $q->with('items')->orderByDesc('opened_at');
            }])
        );
    }

    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        $data = $request->validate([
            'owner_id'      => 'sometimes|exists:owners,id',
            'plate'         => 'sometimes|string|max:10|unique:vehicles,plate,' . $vehicle->id,
            'brand'         => 'sometimes|string|max:100',
            'model'         => 'sometimes|string|max:100',
            'year'          => 'sometimes|integer|min:1950|max:' . (date('Y') + 1),
            'fuel'          => 'sometimes|in:Gasolina,Etanol,Flex,Diesel,GNV,Elétrico,Híbrido',
            'mileage'       => 'sometimes|integer|min:0',
            'fipe_code'     => 'nullable|string|max:20',
            'fipe_model_id' => 'nullable|string|max:50',
            'fipe_price'    => 'nullable|numeric|min:0',
            'fipe_ref_date' => 'nullable|date',
            'notes'         => 'nullable|string',
        ]);

        if (isset($data['plate'])) {
            $data['plate'] = strtoupper(str_replace('-', '', $data['plate']));
        }

        $vehicle->update($data);

        return response()->json($vehicle->fresh('owner'));
    }

    public function destroy(Vehicle $vehicle): JsonResponse
    {
        $vehicle->delete();
        return response()->json(null, 204);
    }

    public function history(Vehicle $vehicle): JsonResponse
    {
        $orders = $vehicle->serviceOrders()
            ->with('items')
            ->orderByDesc('opened_at')
            ->get();

        return response()->json([
            'vehicle' => $vehicle->load('owner'),
            'service_orders' => $orders,
            'total_spent' => $orders->where('status', 'Concluída')->sum('total'),
        ]);
    }
}

