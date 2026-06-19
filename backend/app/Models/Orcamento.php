<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Orcamento extends Model
{
    protected $table = 'orcamentos';

    protected $fillable = [
        'veiculo_id', 'status', 'diagnostico', 'observacoes',
        'forma_pagamento', 'validade', 'valor_total', 'ordem_servico_id',
    ];

    protected $casts = [
        'valor_total' => 'decimal:2',
        'validade'    => 'date',
    ];

    public function vehicle()
    {
        return $this->belongsTo(Vehicle::class, 'veiculo_id');
    }

    public function items()
    {
        return $this->hasMany(OrcamentoItem::class, 'orcamento_id');
    }

    public function recalculateTotal(): void
    {
        $this->valor_total = $this->items()->sum(\Illuminate\Support\Facades\DB::raw('quantidade * valor_unitario'));
        $this->save();
    }
}
