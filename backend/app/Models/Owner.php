<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Owner extends Model
{
    protected $table = 'clientes';

    protected $fillable = [
        'nome', 'telefone', 'email', 'cpf', 'endereco',
    ];

    protected $hidden = [
        'nome', 'telefone', 'endereco',
    ];

    protected $appends = [
        'name', 'phone', 'street', 'number', 'neighborhood', 'complement',
    ];

    public function vehicles()
    {
        return $this->hasMany(Vehicle::class, 'cliente_id');
    }

    public function getNameAttribute(): ?string
    {
        return $this->attributes['nome'] ?? null;
    }

    public function setNameAttribute(?string $value): void
    {
        $this->attributes['nome'] = $value;
    }

    public function getPhoneAttribute(): ?string
    {
        return $this->attributes['telefone'] ?? null;
    }

    public function setPhoneAttribute(?string $value): void
    {
        $this->attributes['telefone'] = $value;
    }

    public function getStreetAttribute(): ?string
    {
        return $this->attributes['endereco'] ?? null;
    }

    public function setStreetAttribute(?string $value): void
    {
        $this->attributes['endereco'] = $value;
    }

    public function getNumberAttribute(): ?string
    {
        return null;
    }

    public function getNeighborhoodAttribute(): ?string
    {
        return null;
    }

    public function getComplementAttribute(): ?string
    {
        return null;
    }
}
