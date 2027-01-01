import { Icon, type IconName } from './Icons'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  availableSites, buildings, canAfford, exchangeCost, laboratory, lockReason, won,
  type Building, type Game, type Resources,
} from './construction'
import './ControlPanel.css'

type PanelProps = {
  game: Game
  onDrag: (building: Building, event: PointerEvent<HTMLButtonElement>) => void
  onTrade: (from: number, to: number) => void
}

const resources = [
  { icon: 'minerals', name: 'Minerały' },
  { icon: 'food', name: 'Żywność' },
  { icon: 'oxygen', name: 'Tlen' },
  { icon: 'wheel', name: 'Zasób drogi' },
] as const

function ResourceCard({ index, amount }: { index: number, amount: number }) {
  const { name, icon } = resources[index]
  const previous = useRef(amount)
  const flash = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (amount > previous.current && flash.current) {
      flash.current.getAnimations().forEach(animation => animation.cancel())
      flash.current.animate([{ opacity: 1 }, { opacity: 1, offset: .25 }, { opacity: 0 }], 750)
    }
    previous.current = amount
  }, [amount])

  return (
    <div className={'card ' + icon} tabIndex={0} role="img" aria-label={name + ' ' + amount}>
      <Icon name={icon} />
      <strong>{amount}</strong>
      <span className="hint" aria-hidden="true">{name}</span>
      <span className="resource-flash" ref={flash} aria-hidden="true" />
    </div>
  )
}

function Exchange({ game, onTrade }: Pick<PanelProps, 'game' | 'onTrade'>) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(0)
  const [to, setTo] = useState(1)
  const ended = won(game)
  const expanded = open && !ended
  const rate = exchangeCost(game)
  const affordable = game.stock[from] >= rate

  function selectSource(index: number) {
    if (to === index) setTo(from)
    setFrom(index)
  }

  function choices(source: boolean) {
    const side = source ? 'Oddajesz' : 'Otrzymujesz'
    return (
      <div className="trade-options" role="group" aria-label={side}>
        {resources.map(({ icon, name }, index) => {
          if (source ? icon === 'wheel' : index === from) return null
          return (
            <button type="button" className={icon} key={icon}
              aria-pressed={index === (source ? from : to)}
              aria-label={side + ' – ' + name}
              onClick={() => source ? selectSource(index) : setTo(index)}>
              <Icon name={icon} />
              {icon === 'wheel' ? 'Droga' : name}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <>
      <button className="exchange" type="button" disabled={ended} aria-expanded={expanded}
        aria-controls="trade-panel" onClick={() => setOpen(!open)}>
        <Icon name="exchange" />
        <span>Kantor</span>
      </button>
      <div className="trade-slot" inert={!expanded}>
        <section id="trade-panel" className="trade-panel" aria-label="Wymiana zasobów">
          <h2>Kantor</h2>
          <div className="trade-rate" aria-hidden="true">
            <span className={resources[from].icon}>{rate}<Icon name={resources[from].icon} /></span>
            <svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="3.5"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12h27m-9-9 9 9-9 9" />
            </svg>
            <span className={resources[to].icon}>1<Icon name={resources[to].icon} /></span>
          </div>
          <div className="trade-columns">
            {choices(true)}
            {choices(false)}
          </div>
          {!affordable && <div className="trade-error" role="status">Za mało zasobów</div>}
          <button type="button" className="trade-confirm" disabled={!affordable || ended}
            aria-label={`Wymień ${rate} × ${resources[from].name} na 1 × ${resources[to].name}`}
            onClick={() => onTrade(from, to)}>
            Wymień
          </button>
        </section>
      </div>
    </>
  )
}

type Offer = {
  icon: IconName
  name: string
  shortName?: string
  cost: Resources
}

const missions: Offer[] = [
  { icon: 'peace', name: 'Misja pokojowa', shortName: 'Pokojowa', cost: [0, 1, 3, 0] },
  { icon: 'offensive', name: 'Misja zaczepna', shortName: 'Zaczepna', cost: [3, 1, 0, 0] },
]

function OfferTile({ offer, reason, badge, instruction, onStart }: {
  offer: Offer
  reason?: string
  badge?: string
  instruction?: string
  onStart?: (event: PointerEvent<HTMLButtonElement>) => void
}) {
  const { icon, name, shortName, cost } = offer
  const price = resources.flatMap((resource, i) =>
    cost[i] ? [{ ...resource, amount: cost[i] }] : [],
  )
  const label = price.map(item => item.name + ' ' + item.amount).join(', ')
  const tip = reason ?? instruction
  return (
    <button className="offer" type="button" aria-disabled={!onStart} onPointerDown={onStart}
      aria-label={[name, badge, label].filter(Boolean).join('. ')} aria-description={tip}>
      <span className="symbol">
        <Icon name={icon} />
        {shortName}
      </span>
      <span className="price">
        {price.map(item => (
          <span key={item.icon} className={item.icon}>
            {item.amount}
            <Icon name={item.icon} />
          </span>
        ))}
      </span>
      {badge && <span className="lab-rate">{badge}</span>}
      <span className="hint" aria-hidden="true">{name}{tip && <small>{tip}</small>}</span>
    </button>
  )
}

export default function ControlPanel({ game, onDrag, onTrade }: PanelProps) {
  const level = laboratory(game)?.level ?? 0
  const labBadge = level === 2 ? 'MAX' : `${exchangeCost(game) - 1} → 1`
  return (
    <aside className="panel" aria-label="Panel kolonii">
      <section className="inventory" aria-label="Zasoby">
        {resources.map(({ icon }, index) => (
          <ResourceCard key={icon} index={index} amount={game.stock[index]} />
        ))}
      </section>
      <section className="construction" aria-label="Budownictwo">
        <h2>Buduj</h2>
        <div className="offers">
          {buildings.map(offer => {
            const reason = lockReason(game, offer.icon) ?? (
              !canAfford(game.stock, offer.cost) ? 'Za mało zasobów'
                : !availableSites(game, offer.icon).length ? 'Brak wolnych pól' : undefined
            )
            const lab = offer.icon === 'lab'
            const upgrade = lab && level === 1
            const instruction = lab
              ? upgrade ? 'Upuść na istniejącym laboratorium' : 'Obniża koszt wymiany w kantorze'
              : offer.icon === 'road' || offer.icon === 'water' ? 'Przeciągnij na biegun' : undefined
            return <OfferTile key={offer.icon} reason={reason} instruction={instruction}
              offer={upgrade ? { ...offer, name: 'Ulepsz laboratorium' } : offer}
              badge={lab ? labBadge : undefined}
              onStart={reason ? undefined : event => onDrag(offer, event)} />
          })}
        </div>
      </section>
      <section className="missions" aria-label="Misje">
        <h2>Misje</h2>
        <div className="offers">
          {missions.map(offer => <OfferTile key={offer.icon} offer={offer} />)}
        </div>
      </section>
      <Exchange game={game} onTrade={onTrade} />
    </aside>
  )
}
