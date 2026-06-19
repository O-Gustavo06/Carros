<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Compra extends Model
{
    protected $table = 'compras';

    protected $fillable = [
        'fornecedor_id', 'fornecedor_nome', 'data_compra', 'nota_fiscal', 'valor_total',
        'status', 'forma_pagamento', 'observacoes',
    ];

    protected $casts = [
        'valor_total' => 'decimal:2',
        'data_compra' => 'date',
    ];

    public function fornecedor()
    {
        return $this->belongsTo(Fornecedor::class, 'fornecedor_id');
    }

    public function itens()
    {
        return $this->hasMany(CompraItem::class, 'compra_id');
    }
}
