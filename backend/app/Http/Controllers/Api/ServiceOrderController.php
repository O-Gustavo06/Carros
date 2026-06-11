<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ServiceOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ServiceOrder::with(['vehicle.owner'])
            ->when($request->filled('vehicle_id'), fn($q) => $q->where('vehicle_id', $request->integer('vehicle_id')))
            ->when($request->filled('status'), fn($q) => $q->where('status', $request->string('status')));

        return response()->json($query->orderByDesc('opened_at')->paginate(15));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'vehicle_id'      => 'required|exists:vehicles,id',
            'status'          => 'sometimes|in:Aberta,Em andamento,Concluída,Cancelada',
            'mileage_at_entry' => 'nullable|integer|min:0',
            'diagnosis'       => 'nullable|string',
            'notes'           => 'nullable|string',
            'payment_method'  => 'nullable|in:Dinheiro,PIX,Cartão de Débito,Cartão de Crédito,Boleto,Outro',
        ]);

        $order = ServiceOrder::create($data);

        return response()->json($order->load('vehicle.owner'), 201);
    }

    public function show(ServiceOrder $serviceOrder): JsonResponse
    {
        return response()->json(
            $serviceOrder->load(['vehicle.owner', 'items'])
        );
    }

    public function update(Request $request, ServiceOrder $serviceOrder): JsonResponse
    {
        $data = $request->validate([
            'status'          => 'sometimes|in:Aberta,Em andamento,Concluída,Cancelada',
            'mileage_at_entry' => 'nullable|integer|min:0',
            'diagnosis'       => 'nullable|string',
            'notes'           => 'nullable|string',
            'payment_method'  => 'nullable|in:Dinheiro,PIX,Cartão de Débito,Cartão de Crédito,Boleto,Outro',
        ]);

        if (isset($data['status']) && $data['status'] === 'Concluída' && $serviceOrder->closed_at === null) {
            $data['closed_at'] = now();
        }

        $serviceOrder->update($data);

        return response()->json($serviceOrder->fresh(['vehicle.owner', 'items']));
    }

    public function destroy(ServiceOrder $serviceOrder): JsonResponse
    {
        $serviceOrder->delete();
        return response()->json(null, 204);
    }
}

