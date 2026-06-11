<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceItem;
use App\Models\ServiceOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceItemController extends Controller
{
    public function store(Request $request, ServiceOrder $serviceOrder): JsonResponse
    {
        $data = $request->validate([
            'type'        => 'required|in:Serviço,Peça',
            'description' => 'required|string|max:255',
            'quantity'    => 'required|numeric|min:0.01',
            'unit_price'  => 'required|numeric|min:0',
        ]);

        $data['service_order_id'] = $serviceOrder->id;
        $item = ServiceItem::create($data);
        $serviceOrder->recalculateTotal();

        return response()->json($item, 201);
    }

    public function update(Request $request, ServiceOrder $serviceOrder, ServiceItem $serviceItem): JsonResponse
    {
        abort_if($serviceItem->service_order_id !== $serviceOrder->id, 404);

        $data = $request->validate([
            'type'        => 'sometimes|in:Serviço,Peça',
            'description' => 'sometimes|string|max:255',
            'quantity'    => 'sometimes|numeric|min:0.01',
            'unit_price'  => 'sometimes|numeric|min:0',
        ]);

        $serviceItem->update($data);
        $serviceOrder->recalculateTotal();

        return response()->json($serviceItem->fresh());
    }

    public function destroy(ServiceOrder $serviceOrder, ServiceItem $serviceItem): JsonResponse
    {
        abort_if($serviceItem->service_order_id !== $serviceOrder->id, 404);

        $serviceItem->delete();
        $serviceOrder->recalculateTotal();

        return response()->json(null, 204);
    }
}

