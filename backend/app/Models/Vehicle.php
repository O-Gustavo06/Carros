<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    protected $table = 'veiculos';

    protected $fillable = [
        'cliente_id', 'placa', 'marca', 'modelo', 'ano', 'cor', 'km_atual',
    ];

    protected $hidden = [
        'cliente_id', 'placa', 'marca', 'modelo', 'ano', 'cor', 'km_atual',
    ];

    protected $appends = [
        'owner_id', 'plate', 'brand', 'model', 'year', 'fuel', 'mileage',
        'fipe_code', 'fipe_model_id', 'fipe_price', 'fipe_ref_date', 'notes',
    ];

    protected $casts = [
        'ano' => 'integer',
    ];

    public function owner()
    {
        return $this->belongsTo(Owner::class, 'cliente_id');
    }

    public function serviceOrders()
    {
        return $this->hasMany(ServiceOrder::class, 'veiculo_id');
    }

    public function getPlateMaskedAttribute(): string
    {
        $plate = strtoupper($this->plate);
        return substr($plate, 0, 3) . '-' . substr($plate, 3);
    }

    public function getOwnerIdAttribute(): ?int
    {
        return $this->attributes['cliente_id'] ?? null;
    }

    public function setOwnerIdAttribute(?int $value): void
    {
        $this->attributes['cliente_id'] = $value;
    }

    public function getPlateAttribute(): ?string
    {
        return $this->attributes['placa'] ?? null;
    }

    public function setPlateAttribute(?string $value): void
    {
        $this->attributes['placa'] = $value;
    }

    public function getBrandAttribute(): ?string
    {
        return $this->attributes['marca'] ?? null;
    }

    public function setBrandAttribute(?string $value): void
    {
        $this->attributes['marca'] = $value;
    }

    public function getModelAttribute(): ?string
    {
        return $this->attributes['modelo'] ?? null;
    }

    public function setModelAttribute(?string $value): void
    {
        $this->attributes['modelo'] = $value;
    }

    public function getYearAttribute(): ?int
    {
        return isset($this->attributes['ano']) ? (int) $this->attributes['ano'] : null;
    }

    public function setYearAttribute(?int $value): void
    {
        $this->attributes['ano'] = $value;
    }

    public function getFuelAttribute(): ?string
    {
        return null;
    }

    public function getMileageAttribute(): ?int
    {
        return isset($this->attributes['km_atual']) ? (int) $this->attributes['km_atual'] : null;
    }

    public function setMileageAttribute(?int $value): void
    {
        $this->attributes['km_atual'] = $value;
    }

    public function getFipeCodeAttribute(): ?string
    {
        return null;
    }

    public function getFipeModelIdAttribute(): ?string
    {
        return null;
    }

    public function getFipePriceAttribute(): ?string
    {
        return null;
    }

    public function getFipeRefDateAttribute(): ?string
    {
        return null;
    }

    public function getNotesAttribute(): ?string
    {
        return $this->attributes['cor'] ?? null;
    }
}
