import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, ChevronDown, Search, Package, AlertTriangle, ArrowLeft } from 'lucide-react'
import { catalogApi } from '../services'
import PageHeader from '../components/PageHeader'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency } from '../lib/utils'

// ─── Breadcrumb ──────────────────────────────────────────────────────────────
function Breadcrumb({ steps, onNavigate }) {
  return (
    <nav className="flex items-center gap-1 text-sm text-gray-500 flex-wrap">
      {steps.map((step, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={14} className="text-gray-300" />}
          <button
            onClick={() => onNavigate(i)}
            className={`hover:text-orange-600 transition-colors ${i === steps.length - 1 ? 'text-gray-900 font-medium pointer-events-none' : ''}`}
          >
            {step}
          </button>
        </span>
      ))}
    </nav>
  )
}

// ─── Card genérico ────────────────────────────────────────────────────────────
function ItemCard({ label, sublabel, img, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 hover:border-orange-300 hover:bg-orange-50 transition-all text-left w-full group"
    >
      {img && (
        <img src={img} alt="" className="w-12 h-12 object-contain rounded bg-gray-50 flex-shrink-0" onError={(e) => { e.target.style.display = 'none' }} />
      )}
      {!img && (
        <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center flex-shrink-0">
          <Package size={16} className="text-gray-400" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate group-hover:text-orange-700">{label}</p>
        {sublabel && <p className="text-xs text-gray-400 truncate">{sublabel}</p>}
      </div>
      {badge && <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full flex-shrink-0">{badge}</span>}
      <ChevronRight size={16} className="text-gray-300 group-hover:text-orange-400 flex-shrink-0" />
    </button>
  )
}

// ─── Peça individual ─────────────────────────────────────────────────────────
function PartRow({ part, onAddToOrder }) {
  const [price, setPrice] = useState(null)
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
    <div className="flex items-start gap-3 py-3 border-b last:border-0">
      <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded mt-0.5 flex-shrink-0">
        {part.positionNumber ?? '—'}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{part.name}</p>
        {part.number && (
          <p className="text-xs text-gray-500 font-mono">{part.number}</p>
        )}
        {part.description && (
          <p className="text-xs text-gray-400 mt-0.5 line-clamp-2"
            dangerouslySetInnerHTML={{ __html: part.description }} />
        )}
        {part.notice && (
          <p className="text-xs text-amber-600 mt-0.5">{part.notice}</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        {price ? (
          <span className="text-sm font-bold text-green-700">{formatCurrency(parseFloat(price.price ?? 0))}</span>
        ) : (
          <button
            onClick={fetchPrice}
            disabled={loadingPrice || !part.number}
            className="text-xs text-orange-600 hover:text-orange-800 underline disabled:no-underline disabled:text-gray-400"
          >
            {loadingPrice ? 'buscando...' : 'ver preço'}
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Aviso de chave ausente ───────────────────────────────────────────────────
function KeyWarning() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center">
        <AlertTriangle size={28} className="text-amber-500" />
      </div>
      <div>
        <p className="font-semibold text-gray-800">API Key não configurada</p>
        <p className="text-sm text-gray-500 mt-1 max-w-sm">
          Configure a variável <code className="bg-gray-100 px-1 rounded">PARTS_CATALOG_KEY</code> no arquivo{' '}
          <code className="bg-gray-100 px-1 rounded">backend/.env</code> com sua chave da{' '}
          <a href="https://parts-catalogs.com" target="_blank" rel="noreferrer" className="text-orange-600 underline">
            parts-catalogs.com
          </a>
        </p>
      </div>
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function Catalogo() {
  // Navegação em pilha: cada item = { level, label, data }
  const [nav, setNav] = useState([]) // pilha de seleções
  const [suggestQuery, setSuggestQuery] = useState('')
  const [suggestResults, setSuggestResults] = useState([])
  const [searching, setSearching] = useState(false)

  const selected = nav[nav.length - 1] ?? null

  // Nível 0: catálogos
  const { data: catalogsData, isFetching: fetchingCatalogs, error: errorCatalogs, isError: isCatalogError } = useQuery({
    queryKey: ['catalog-catalogs'],
    queryFn: () => catalogApi.catalogs().then(r => r.data),
    retry: false,
  })

  // Nível 1: modelos
  const { data: modelsData, isFetching: fetchingModels } = useQuery({
    queryKey: ['catalog-models', selected?.catalogId],
    queryFn: () => catalogApi.models(selected.catalogId).then(r => r.data),
    enabled: nav.length === 1,
  })

  // Nível 2: veículos
  const { data: carsData, isFetching: fetchingCars } = useQuery({
    queryKey: ['catalog-cars', selected?.catalogId, selected?.modelId],
    queryFn: () => catalogApi.cars(selected.catalogId, { modelId: selected.modelId }).then(r => r.data),
    enabled: nav.length === 2,
  })

  // Nível 3: grupos
  const { data: groupsData, isFetching: fetchingGroups } = useQuery({
    queryKey: ['catalog-groups', selected?.catalogId, selected?.carId, selected?.groupId],
    queryFn: () => catalogApi.groups(selected.catalogId, { carId: selected.carId, groupId: selected.groupId ?? undefined }).then(r => r.data),
    enabled: nav.length === 3 || nav.length === 4,
  })

  // Nível N: peças (quando hasParts == true)
  const { data: partsData, isFetching: fetchingParts } = useQuery({
    queryKey: ['catalog-parts', selected?.catalogId, selected?.carId, selected?.groupId],
    queryFn: () => catalogApi.parts(selected.catalogId, { carId: selected.carId, groupId: selected.groupId }).then(r => r.data),
    enabled: !!(selected?.hasParts && selected?.groupId),
  })

  function navigate(item) {
    setNav(prev => [...prev, item])
  }

  function breadcrumbNavigate(index) {
    setNav(prev => prev.slice(0, index + 1))
  }

  function goBack() {
    setNav(prev => prev.slice(0, -1))
  }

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

  // Detecta erro de chave ausente
  const isKeyMissing = isCatalogError && errorCatalogs?.response?.status === 503

  const breadcrumbLabels = ['Catálogos', ...nav.map(n => n.label)]

  // isFetching = true apenas enquanto há requisição HTTP ativa (false após erro/sucesso)
  const loading =
    (nav.length === 0 && fetchingCatalogs) ||
    (nav.length === 1 && fetchingModels) ||
    (nav.length === 2 && fetchingCars) ||
    (nav.length >= 3 && !selected?.hasParts && fetchingGroups) ||
    (selected?.hasParts && fetchingParts)

  return (
    <div>
      <PageHeader
        title="Catálogo de Peças"
        description="Navegue por marcas, modelos e peças do catálogo automotivo"
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        {/* Breadcrumb + botão voltar */}
        <div className="px-6 py-4 border-b flex items-center gap-3">
          {nav.length > 0 && (
            <button onClick={goBack} className="text-gray-400 hover:text-gray-700 transition-colors">
              <ArrowLeft size={18} />
            </button>
          )}
          <Breadcrumb
            steps={breadcrumbLabels}
            onNavigate={(i) => {
              if (i === 0) setNav([])
              else breadcrumbNavigate(i - 1)
            }}
          />
        </div>

        <div className="p-6">
          {isKeyMissing ? (
            <KeyWarning />
          ) : loading ? (
            <PageSpinner />
          ) : (
            <>
              {/* ── Nível 0: Catálogos ── */}
              {nav.length === 0 && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-medium">
                    Selecione a marca / catálogo
                  </p>
                  {!catalogsData || catalogsData.length === 0 ? (
                    <EmptyState message="Nenhum catálogo disponível" />
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {(Array.isArray(catalogsData) ? catalogsData : []).map((cat) => (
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

              {/* ── Nível 1: Modelos ── */}
              {nav.length === 1 && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-medium">
                    Modelos — {selected.label}
                  </p>
                  {!modelsData || modelsData.length === 0 ? (
                    <EmptyState message="Nenhum modelo encontrado" />
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {(Array.isArray(modelsData) ? modelsData : []).map((model) => (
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

              {/* ── Nível 2: Veículos ── */}
              {nav.length === 2 && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-medium">
                    Veículos — {selected.label}
                  </p>
                  {!carsData || carsData.length === 0 ? (
                    <EmptyState message="Nenhum veículo encontrado" />
                  ) : (
                    <div className="space-y-2">
                      {(Array.isArray(carsData) ? carsData : []).map((car) => (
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

              {/* ── Nível 3+: Grupos e subgrupos ── */}
              {nav.length >= 3 && !selected.hasParts && (
                <div>
                  {/* Busca por sugestão dentro do catálogo */}
                  <div className="flex gap-2 mb-5">
                    <div className="flex-1 flex items-center gap-2 border rounded-lg px-3 py-2">
                      <Search size={14} className="text-gray-400" />
                      <input
                        className="flex-1 text-sm outline-none placeholder-gray-400"
                        placeholder="Buscar peça neste catálogo..."
                        value={suggestQuery}
                        onChange={(e) => setSuggestQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSuggest(selected.catalogId)}
                      />
                    </div>
                    <button
                      onClick={() => handleSuggest(selected.catalogId)}
                      disabled={searching}
                      className="px-4 py-2 rounded-lg bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
                    >
                      {searching ? '...' : 'Buscar'}
                    </button>
                  </div>

                  {suggestResults.length > 0 && (
                    <div className="mb-4 border rounded-lg divide-y text-sm">
                      {suggestResults.map((s) => (
                        <div key={s.sid} className="px-4 py-2 text-gray-700">{s.name}</div>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-medium">
                    Grupos de peças
                  </p>
                  {!groupsData || groupsData.length === 0 ? (
                    <EmptyState message="Nenhum grupo encontrado" />
                  ) : (
                    <div className="space-y-2">
                      {(Array.isArray(groupsData) ? groupsData : []).map((group) => (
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

              {/* ── Nível N: Peças ── */}
              {selected?.hasParts && (
                <div>
                  <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide font-medium">
                    Peças — {selected.label}
                  </p>
                  {!partsData ? (
                    <EmptyState message="Nenhuma peça encontrada" />
                  ) : (
                    <div>
                      {/* Imagem do esquema, se houver */}
                      {partsData.img && (
                        <img
                          src={partsData.img}
                          alt="Diagrama"
                          className="w-full max-h-80 object-contain rounded-lg border mb-6 bg-gray-50"
                        />
                      )}
                      {(partsData.partGroups ?? []).map((group, gi) => (
                        <div key={gi} className="mb-6">
                          {group.name && (
                            <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                              <span className="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full">{group.number}</span>
                              {group.name}
                            </h3>
                          )}
                          {group.description && (
                            <p className="text-xs text-gray-400 mb-3">{group.description}</p>
                          )}
                          <div className="border rounded-lg px-4 divide-y">
                            {(group.parts ?? []).map((part) => (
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
