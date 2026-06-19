<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OrcamentoItem extends Model
{
    protected $table = 'orcamento_itens';

    protected $fillable = [
        'orcamento_id', 'tipo', 'descricao', 'quantidade', 'valor_unitario', 'valor_total',
    ];

    protected $casts = [
        'quantidade'     => 'decimal:2',
        'valor_unitario' => 'decimal:2',
        'valor_total'    => 'decimal:2',
    ];

    public function orcamento()
    {
        return $this->belongsTo(Orcamento::class, 'orcamento_id');
    }

    // Acessors para compatibilidade com o frontend
    public function getTypeAttribute(): string   { return $this->tipo; }
    public function getDescriptionAttribute(): string { return $this->descricao; }
    public function getQuantityAttribute(): float { return (float) $this->quantidade; }
    public function getUnitPriceAttribute(): float { return (float) $this->valor_unitario; }
    public function getSubtotalAttribute(): float { return (float) $this->valor_total; }

    protected $appends = ['type', 'description', 'quantity', 'unit_price', 'subtotal'];
    protected $hidden  = ['tipo', 'descricao', 'quantidade', 'valor_unitario', 'valor_total', 'orcamento_id'];
}
