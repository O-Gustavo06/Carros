<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    protected $fillable = [
        'owner_id', 'plate', 'brand', 'model', 'year', 'fuel', 'mileage',
        'fipe_code', 'fipe_model_id', 'fipe_price', 'fipe_ref_date', 'notes',
    ];

    protected $casts = [
        'fipe_price' => 'decimal:2',
        'fipe_ref_date' => 'date',
    ];

    public function owner()
    {
        return $this->belongsTo(Owner::class);
    }

    public function serviceOrders()
    {
        return $this->hasMany(ServiceOrder::class);
    }

    public function getPlateMaskedAttribute(): string
    {
        $plate = strtoupper($this->plate);
        return substr($plate, 0, 3) . '-' . substr($plate, 3);
    }
}
