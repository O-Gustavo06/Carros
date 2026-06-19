<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class ServiceOrder extends Model
{
    protected $table = 'ordens_servico';

    protected $fillable = [
        'veiculo_id', 'status', 'km_entrada', 'diagnostico',
        'descricao', 'observacoes', 'valor_total', 'data_entrada', 'data_saida',
    ];

    protected $hidden = [
        'veiculo_id', 'km_entrada', 'diagnostico', 'descricao', 'observacoes',
        'valor_total', 'data_entrada', 'data_saida', 'status', 'mecanico_id', 'data_previsao',
    ];

    protected $appends = [
        'vehicle_id', 'status_label', 'status', 'mileage_at_entry', 'diagnosis',
        'notes', 'total', 'payment_method', 'opened_at', 'closed_at',
    ];

    protected $casts = [
        'valor_total' => 'decimal:2',
        'data_entrada' => 'datetime',
        'data_saida' => 'datetime',
    ];

    public function vehicle()
    {
        return $this->belongsTo(Vehicle::class, 'veiculo_id');
    }

    public function items()
    {
        return $this->hasMany(ServiceItem::class, 'ordem_servico_id');
    }

    public function recalculateTotal(): void
    {
        $servicesTotal = DB::table('servicos')
            ->where('ordem_servico_id', $this->id)
            ->sum('valor_total');

        $partsTotal = DB::table('os_pecas')
            ->where('ordem_servico_id', $this->id)
            ->selectRaw('COALESCE(SUM(COALESCE(quantidade, 1) * valor_unitario), 0) as total')
            ->value('total');

        $this->valor_total = (float) $servicesTotal + (float) ($partsTotal ?? 0);
        $this->save();
    }

    public function getVehicleIdAttribute(): ?int
    {
        return $this->attributes['veiculo_id'] ?? null;
    }

    public function setVehicleIdAttribute(?int $value): void
    {
        $this->attributes['veiculo_id'] = $value;
    }

    public function getStatusAttribute(?string $value): ?string
    {
        return match ($value) {
            'aberta' => 'Aberta',
            'em_andamento' => 'Em andamento',
            'aguardando_peca' => 'Aguardando peça',
            'concluida' => 'Concluída',
            'cancelada' => 'Cancelada',
            default => $value,
        };
    }

    public function setStatusAttribute(?string $value): void
    {
        $this->attributes['status'] = match ($value) {
            'Aberta' => 'aberta',
            'Em andamento' => 'em_andamento',
            'Aguardando peça' => 'aguardando_peca',
            'Concluída' => 'concluida',
            'Cancelada' => 'cancelada',
            default => $value,
        };
    }

    public function getStatusLabelAttribute(): ?string
    {
        return $this->status;
    }

    public function getMileageAtEntryAttribute(): ?int
    {
        return isset($this->attributes['km_entrada']) ? (int) $this->attributes['km_entrada'] : null;
    }

    public function setMileageAtEntryAttribute(?int $value): void
    {
        $this->attributes['km_entrada'] = $value;
    }

    public function getDiagnosisAttribute(): ?string
    {
        return $this->attributes['diagnostico'] ?? null;
    }

    public function setDiagnosisAttribute(?string $value): void
    {
        $this->attributes['diagnostico'] = $value;
    }

    public function getNotesAttribute(): ?string
    {
        return $this->attributes['observacoes'] ?? null;
    }

    public function setNotesAttribute(?string $value): void
    {
        $this->attributes['observacoes'] = $value;
    }

    public function getTotalAttribute(): ?string
    {
        return isset($this->attributes['valor_total']) ? number_format((float) $this->attributes['valor_total'], 2, '.', '') : null;
    }

    public function getPaymentMethodAttribute(): ?string
    {
        return null;
    }

    public function getOpenedAtAttribute(): ?string
    {
        return $this->data_entrada?->toJSON();
    }

    public function setOpenedAtAttribute(mixed $value): void
    {
        $this->attributes['data_entrada'] = $value;
    }

    public function getClosedAtAttribute(): ?string
    {
        return $this->data_saida?->toJSON();
    }

    public function setClosedAtAttribute(mixed $value): void
    {
        $this->attributes['data_saida'] = $value;
    }
}
