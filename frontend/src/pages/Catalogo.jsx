import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, ChevronDown, Search, Package, AlertTriangle, ArrowLeft, Tag } from 'lucide-react'
import { catalogApi } from '../services'
import PageHeader from '../components/PageHeader'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency } from '../lib/utils'

// ── Breadcrumb ────────────────────────────────────────────────────────────────
function Breadcrumb({ steps, onNavigate }) {
  return (
    <nav className="flex items-center gap-1 text-sm flex-wrap">
      {steps.map((step, i) => {
        const isLast = i === steps.length - 1
        return (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={13} className="text-gray-300 flex-shrink-0" />}
            <button
              onClick={() => !isLast && onNavigate(i)}
              className={`transition-colors rounded px-1 py-0.5 ${
                isLast
                  ? 'text-gray-900 font-semibold cursor-default'
                  : 'text-gray-400 hover:text-orange-600 hover:bg-orange-50'
              }`}
            >
              {step}
            </button>
          </span>
        )
      })}
    </nav>
  )
}

// ── Card genérico ─────────────────────────────────────────────────────────────
function ItemCard({ label, sublabel, img, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 p-3.5 rounded-xl border border-gray-100 hover:border-orange-300 hover:bg-orange-50/60 transition-all text-left w-full group shadow-sm hover:shadow-md"
    >
      {img ? (
        <img
          src={img} alt=""
          className="w-12 h-12 object-contain rounded-lg bg-gray-50 flex-shrink-0 border border-gray-100"
          onError={e => { e.target.style.display = 'none' }}
        />
      ) : (
        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
          <Package size={16} className="text-gray-400" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-orange-700 transition-colors">{label}</p>
        {sublabel && <p className="text-xs text-gray-400 truncate mt-0.5">{sublabel}</p>}
      </div>
      {badge && (
        <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-semibold flex-shrink-0">
          {badge}
        </span>
      )}
      <ChevronRight size={15} className="text-gray-300 group-hover:text-orange-400 flex-shrink-0 transition-colors" />
    </button>
  )
}

// ── Peça individual ───────────────────────────────────────────────────────────
function PartRow({ part }) {
  const [price, setPrice]             = useState(null)
  const [loadingPrice, setLoadingPrice] = useState(false)

  async function fetchPrice() {
    if (!part.number) return
    setLoadingPrice(true)
    try {
      const res = await catalogApi.price(part.number, '')
      setPrice(res.data)
    } catch {
      setPrice(null)
    } finally {
      setLoadingPrice(false)
    }
  }

  return (
    <div className="flex items-start gap-3 py-3.5 border-b last:border-0 hover:bg-gray-50/60 px-4 -mx-4 rounded-lg transition-colors">
      <span className="text-xs font-mono bg-gray-100 text-gray-500 px-2 py-0.5 rounded mt-0.5 flex-shrink-0 min-w-[2rem] text-center">
        {part.positionNumber ?? '—'}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{part.name}</p>
        {part.number && (
          <p className="text-xs text-gray-400 font-mono mt-0.5">{part.number}</p>
        )}
        {part.description && (
          <p className="text-xs text-gray-400 mt-1 line-clamp-2"
            dangerouslySetInnerHTML={{ __html: part.description }} />
        )}
        {part.notice && (
          <p className="text-xs text-amber-600 mt-1 font-medium">{part.notice}</p>
        )}
      </div>
      <div className="flex-shrink-0">
        {price ? (
          <span className="text-sm font-bold text-green-600">
            {formatCurrency(parseFloat(price.price ?? 0))}
          </span>
        ) : (
          <button
            onClick={fetchPrice}
            disabled={loadingPrice || !part.number}
            className="inline-flex items-center gap-1 text-xs text-orange-600 hover:text-orange-800 font-semibold disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            <Tag size={11} />
            {loadingPrice ? 'buscando...' : 'ver preço'}
          </button>
        )}
      </div>
    </div>
  )
}

// ── Aviso de chave ausente ────────────────────────────────────────────────────
function KeyWarning() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-5 text-center">
      <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center border border-amber-200">
        <AlertTriangle size={28} className="text-amber-500" />
      </div>
      <div>
        <p className="font-bold text-gray-800 text-base">API Key não configurada</p>
        <p className="text-sm text-gray-500 mt-2 max-w-sm leading-relaxed">
          Configure a variável{' '}
          <code className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded font-mono text-xs">PARTS_CATALOG_KEY</code>
          {' '}no arquivo{' '}
          <code className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded font-mono text-xs">backend/.env</code>
          {' '}com sua chave da{' '}
          <a href="https://parts-catalogs.com" target="_blank" rel="noreferrer"
            className="text-orange-600 underline font-semibold">
            parts-catalogs.com
          </a>
        </p>
      </div>
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Catalogo() {
  const [nav, setNav]                   = useState([])
  const [suggestQuery, setSuggestQuery] = useState('')
  const [suggestResults, setSuggestResults] = useState([])
  const [searching, setSearching]       = useState(false)

  const selected = nav[nav.length - 1] ?? null

  const { data: catalogsData, isFetching: fetchingCatalogs, error: errorCatalogs, isError: isCatalogError } = useQuery({
    queryKey: ['catalog-catalogs'],
    queryFn: () => catalogApi.catalogs().then(r => r.data),
    retry: false,
  })
  const { data: modelsData, isFetching: fetchingModels } = useQuery({
    queryKey: ['catalog-models', selected?.catalogId],
    queryFn: () => catalogApi.models(selected.catalogId).then(r => r.data),
    enabled: nav.length === 1,
  })
  const { data: carsData, isFetching: fetchingCars } = useQuery({
    queryKey: ['catalog-cars', selected?.catalogId, selected?.modelId],
    queryFn: () => catalogApi.cars(selected.catalogId, { modelId: selected.modelId }).then(r => r.data),
    enabled: nav.length === 2,
  })
  const { data: groupsData, isFetching: fetchingGroups } = useQuery({
    queryKey: ['catalog-groups', selected?.catalogId, selected?.carId, selected?.groupId],
    queryFn: () => catalogApi.groups(selected.catalogId, { carId: selected.carId, groupId: selected.groupId ?? undefined }).then(r => r.data),
    enabled: nav.length === 3 || nav.length === 4,
  })
  const { data: partsData, isFetching: fetchingParts } = useQuery({
    queryKey: ['catalog-parts', selected?.catalogId, selected?.carId, selected?.groupId],
    queryFn: () => catalogApi.parts(selected.catalogId, { carId: selected.carId, groupId: selected.groupId }).then(r => r.data),
    enabled: !!(selected?.hasParts && selected?.groupId),
  })

  function navigate(item)          { setNav(prev => [...prev, item]) }
  function breadcrumbNavigate(i)   { setNav(prev => prev.slice(0, i + 1)) }
  function goBack()                { setNav(prev => prev.slice(0, -1)) }

  async function handleSuggest(catalogId) {
    if (!suggestQuery.trim() || !catalogId) return
    setSearching(true)
    try {
      const res = await catalogApi.groupsSuggest(catalogId, suggestQuery)
      setSuggestResults(res.data ?? [])
    } catch {
      setSuggestResults([])
    } finally {
      setSearching(false)
    }
  }

  const isKeyMissing = isCatalogError && errorCatalogs?.response?.status === 503
  const breadcrumbLabels = ['Catálogos', ...nav.map(n => n.label)]
  const loading =
    (nav.length === 0 && fetchingCatalogs) ||
    (nav.length === 1 && fetchingModels) ||
    (nav.length === 2 && fetchingCars) ||
    (nav.length >= 3 && !selected?.hasParts && fetchingGroups) ||
    (selected?.hasParts && fetchingParts)

  const levelLabel = ['marca / catálogo', 'modelo', 'versão', 'grupo de peças', 'peças'][nav.length] ?? 'peças'

  return (
    <div>
      <PageHeader
        title="Catálogo de Peças"
        description="Navegue por marcas, modelos e peças do catálogo automotivo"
      />

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Breadcrumb */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
          {nav.length > 0 && (
            <button onClick={goBack}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors flex-shrink-0">
              <ArrowLeft size={16} />
            </button>
          )}
          <Breadcrumb
            steps={breadcrumbLabels}
            onNavigate={i => { if (i === 0) setNav([]); else breadcrumbNavigate(i - 1) }}
          />
        </div>

        <div className="p-6">
          {isKeyMissing ? (
            <KeyWarning />
          ) : loading ? (
            <PageSpinner />
          ) : (
            <>
              {/* ── Catálogos ── */}
              {nav.length === 0 && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-semibold">
                    Selecione a {levelLabel}
                  </p>
                  {!catalogsData || catalogsData.length === 0 ? (
                    <EmptyState message="Nenhum catálogo disponível" />
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {(Array.isArray(catalogsData) ? catalogsData : []).map(cat => (
                        <ItemCard
                          key={cat.id}
                          label={cat.name}
                          sublabel={`${cat.modelsCount ?? '?'} modelos`}
                          badge={cat.hasVinCheck ? 'VIN' : undefined}
                          onClick={() => navigate({ level: 'models', label: cat.name, catalogId: cat.id })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Modelos ── */}
              {nav.length === 1 && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-semibold">
                    Selecione o {levelLabel}
                  </p>
                  {!modelsData || modelsData.length === 0 ? (
                    <EmptyState message="Nenhum modelo encontrado" />
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {(Array.isArray(modelsData) ? modelsData : []).map(model => (
                        <ItemCard
                          key={model.id}
                          label={model.name}
                          img={model.img}
                          onClick={() => navigate({ ...selected, level: 'cars', label: model.name, modelId: model.id })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Veículos ── */}
              {nav.length === 2 && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-semibold">
                    Selecione a {levelLabel}
                  </p>
                  {!carsData || carsData.length === 0 ? (
                    <EmptyState message="Nenhum veículo encontrado" />
                  ) : (
                    <div className="space-y-2">
                      {(Array.isArray(carsData) ? carsData : []).map(car => (
                        <ItemCard
                          key={car.id}
                          label={car.name}
                          sublabel={car.description}
                          onClick={() => navigate({ ...selected, level: 'groups', label: car.name, carId: car.id, criteria: car.criteria })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Grupos ── */}
              {nav.length >= 3 && !selected.hasParts && (
                <div>
                  {/* Busca */}
                  <div className="flex gap-2 mb-6">
                    <div className="flex-1 flex items-center gap-2 border border-gray-200 rounded-xl px-3.5 py-2.5 bg-gray-50 focus-within:border-orange-400 focus-within:bg-white transition-colors">
                      <Search size={14} className="text-gray-400 flex-shrink-0" />
                      <input
                        className="flex-1 text-sm outline-none placeholder-gray-400 bg-transparent"
                        placeholder="Buscar peça neste catálogo..."
                        value={suggestQuery}
                        onChange={e => setSuggestQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSuggest(selected.catalogId)}
                      />
                    </div>
                    <button
                      onClick={() => handleSuggest(selected.catalogId)}
                      disabled={searching}
                      className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold disabled:opacity-50 transition-colors shadow-sm">
                      {searching ? '...' : 'Buscar'}
                    </button>
                  </div>

                  {suggestResults.length > 0 && (
                    <div className="mb-5 border border-gray-100 rounded-xl divide-y bg-white shadow-sm overflow-hidden">
                      {suggestResults.map(s => (
                        <div key={s.sid} className="px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                          {s.name}
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-gray-400 mb-3 uppercase tracking-wide font-semibold">
                    Selecione o {levelLabel}
                  </p>
                  {!groupsData || groupsData.length === 0 ? (
                    <EmptyState message="Nenhum grupo encontrado" />
                  ) : (
                    <div className="space-y-2">
                      {(Array.isArray(groupsData) ? groupsData : []).map(group => (
                        <ItemCard
                          key={group.id}
                          label={group.name}
                          sublabel={group.description}
                          img={group.img}
                          badge={group.hasParts ? 'Tem peças' : undefined}
                          onClick={() => navigate({
                            ...selected,
                            level: group.hasParts ? 'parts' : 'groups',
                            label: group.name,
                            groupId: group.id,
                            hasParts: group.hasParts,
                          })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Peças ── */}
              {selected?.hasParts && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-semibold">
                    Peças — {selected.label}
                  </p>
                  {!partsData ? (
                    <EmptyState message="Nenhuma peça encontrada" />
                  ) : (
                    <div className="space-y-6">
                      {partsData.img && (
                        <img
                          src={partsData.img} alt="Diagrama"
                          className="w-full max-h-80 object-contain rounded-xl border border-gray-100 bg-gray-50 shadow-sm"
                        />
                      )}
                      {(partsData.partGroups ?? []).map((group, gi) => (
                        <div key={gi} className="bg-gray-50 rounded-xl border border-gray-100 p-4">
                          {group.name && (
                            <h3 className="text-sm font-bold text-gray-800 mb-1 flex items-center gap-2">
                              <span className="bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
                                {group.number}
                              </span>
                              {group.name}
                            </h3>
                          )}
                          {group.description && (
                            <p className="text-xs text-gray-400 mb-3">{group.description}</p>
                          )}
                          <div className="divide-y divide-gray-100">
                            {(group.parts ?? []).map(part => (
                              <PartRow key={part.id ?? part.number} part={part} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}