<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceOrder;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VehicleController extends Controller
{
    private function normalizeVehiclePayload(Request $request): array
    {
        $normalized = [];

        if ($request->has('owner_id')) {
            $normalized['owner_id'] = (int) preg_replace('/\D+/', '', (string) $request->input('owner_id'));
        }

        if ($request->has('plate')) {
            $normalized['plate'] = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) $request->input('plate')));
        }

        if ($request->has('year')) {
            $normalized['year'] = (int) preg_replace('/\D+/', '', (string) $request->input('year'));
        }

        if ($request->has('mileage')) {
            $normalized['mileage'] = (int) preg_replace('/\D+/', '', (string) $request->input('mileage'));
        }

        return $normalized;
    }

    public function index(Request $request): JsonResponse
    {
        $query = Vehicle::with('owner');

        if ($request->filled('plate')) {
            $plate = strtoupper(str_replace('-', '', $request->string('plate')));
            $query->where('placa', $plate);
        }

        if ($request->filled('owner_id')) {
            $query->where('cliente_id', $request->integer('owner_id'));
        }

        return response()->json($query->orderBy('placa')->paginate(15));
    }

    public function store(Request $request): JsonResponse
    {
        $request->merge($this->normalizeVehiclePayload($request));

        $data = $request->validate([
            'owner_id'      => 'required|exists:clientes,id',
            'plate'         => 'required|string|max:10|unique:veiculos,placa',
            'brand'         => 'required|string|max:100',
            'model'         => 'required|string|max:100',
            'year'          => 'required|integer|min:1950|max:' . (date('Y') + 1),
            'fuel'          => 'nullable|string|max:50',
            'mileage'       => 'required|integer|min:0',
            'notes'         => 'nullable|string|max:30',
        ]);

        $vehicle = Vehicle::create([
            'cliente_id' => $data['owner_id'],
            'placa' => strtoupper(str_replace('-', '', $data['plate'])),
            'marca' => $data['brand'],
            'modelo' => $data['model'],
            'ano' => $data['year'],
            'cor' => $data['notes'] ?? null,
            'km_atual' => $data['mileage'],
        ]);

        return response()->json($vehicle->load('owner'), 201);
    }

    public function show(Vehicle $vehicle): JsonResponse
    {
        $vehicle->load('owner');
        $orders = $vehicle->serviceOrders()->with('vehicle.owner')->orderByDesc('data_entrada')->get();

        return response()->json([
            ...$vehicle->toArray(),
            'owner' => $vehicle->owner,
            'serviceOrders' => $orders->map(fn (ServiceOrder $order) => $this->serializeOrder($order))->values(),
        ]);
    }

    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        $request->merge($this->normalizeVehiclePayload($request));

        $data = $request->validate([
            'owner_id'      => 'sometimes|exists:clientes,id',
            'plate'         => 'sometimes|string|max:10|unique:veiculos,placa,' . $vehicle->id,
            'brand'         => 'sometimes|string|max:100',
            'model'         => 'sometimes|string|max:100',
            'year'          => 'sometimes|integer|min:1950|max:' . (date('Y') + 1),
            'fuel'          => 'sometimes|nullable|string|max:50',
            'mileage'       => 'sometimes|integer|min:0',
            'notes'         => 'sometimes|nullable|string|max:30',
        ]);

        $vehicle->update([
            'cliente_id' => $data['owner_id'] ?? $vehicle->owner_id,
            'placa' => isset($data['plate']) ? strtoupper(str_replace('-', '', $data['plate'])) : $vehicle->plate,
            'marca' => $data['brand'] ?? $vehicle->brand,
            'modelo' => $data['model'] ?? $vehicle->model,
            'ano' => $data['year'] ?? $vehicle->year,
            'cor' => array_key_exists('notes', $data) ? $data['notes'] : $vehicle->notes,
            'km_atual' => $data['mileage'] ?? $vehicle->mileage,
        ]);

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
            ->with('vehicle.owner')
            ->orderByDesc('data_entrada')
            ->get();

        return response()->json([
            'vehicle' => $vehicle->load('owner'),
            'service_orders' => $orders->map(fn (ServiceOrder $order) => $this->serializeOrder($order))->values(),
            'total_spent' => $orders->where('status', 'Concluída')->sum('total'),
        ]);
    }

    private function serializeOrder(ServiceOrder $order): array
    {
        return [
            ...$order->toArray(),
            'vehicle' => $order->vehicle?->load('owner'),
            'items' => $this->listLegacyItems($order),
        ];
    }

    private function listLegacyItems(ServiceOrder $serviceOrder): array
    {
        $services = DB::table('servicos')
            ->where('ordem_servico_id', $serviceOrder->id)
            ->get()
            ->map(fn ($item) => [
                'id' => 'servico:' . $item->id,
                'service_order_id' => $serviceOrder->id,
                'type' => 'Serviço',
                'description' => $item->descricao,
                'quantity' => (float) ($item->quantidade ?? 1),
                'unit_price' => (float) $item->valor_unitario,
                'subtotal' => (float) ($item->valor_total ?? (($item->quantidade ?? 1) * $item->valor_unitario)),
                'created_at' => $item->created_at,
            ]);

        $parts = DB::table('os_pecas as op')
            ->leftJoin('pecas as p', 'p.id', '=', 'op.peca_id')
            ->where('op.ordem_servico_id', $serviceOrder->id)
            ->get([
                'op.id',
                'op.quantidade',
                'op.valor_unitario',
                'op.created_at',
                'p.nome as peca_nome',
            ])
            ->map(fn ($item) => [
                'id' => 'peca:' . $item->id,
                'service_order_id' => $serviceOrder->id,
                'type' => 'Peça',
                'description' => $item->peca_nome ?? 'Peça #' . $item->id,
                'quantity' => (float) ($item->quantidade ?? 1),
                'unit_price' => (float) $item->valor_unitario,
                'subtotal' => (float) (($item->quantidade ?? 1) * $item->valor_unitario),
                'created_at' => $item->created_at,
            ]);

        return $services
            ->concat($parts)
            ->sortBy('created_at')
            ->values()
            ->map(fn ($item) => collect($item)->except('created_at')->all())
            ->all();
    }
}

