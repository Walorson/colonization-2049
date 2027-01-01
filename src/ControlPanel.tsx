import { Icon, type IconName } from './Icons'
import type { PointerEvent } from 'react'
import { availableSites, buildings, canAfford, lockReason, type Building, type Game, type Resources } from './construction'
import './ControlPanel.css'

type PanelProps = {
  game: Game
  onDrag: (building: Building, event: PointerEvent<HTMLButtonElement>) => void
}

const resources = [
  { icon: 'minerals', name: 'Minerały' },
  { icon: 'food', name: 'Żywność' },
  { icon: 'oxygen', name: 'Tlen' },
  { icon: 'wheel', name: 'Zasób drogi' },
] as const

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

function OfferTile({ offer, reason, onStart }: {
  offer: Offer
  reason?: string
  onStart?: (event: PointerEvent<HTMLButtonElement>) => void
}) {
  const { icon, name, shortName, cost } = offer
  const price = resources.flatMap((resource, i) =>
    cost[i] ? [{ ...resource, amount: cost[i] }] : [],
  )
  const label = price.map(item => item.name + ' ' + item.amount).join(', ')
  const tip = reason ?? (icon === 'road' || icon === 'water' ? 'Przeciągnij na biegun' : undefined)
  return (
    <button className="offer" type="button" aria-disabled={!onStart} onPointerDown={onStart} aria-label={name + '. ' + label} aria-description={tip}>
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
      <span className="hint" aria-hidden="true">{name}{tip && <small>{tip}</small>}</span>
    </button>
  )
}

export default function ControlPanel({ game, onDrag }: PanelProps) {
  return (
    <aside className="panel" aria-label="Panel kolonii">
      <section className="inventory" aria-label="Zasoby">
        {resources.map(({ icon, name }, index) => (
          <div className={'card ' + icon} key={icon} tabIndex={0} role="img"
            aria-label={name + ' ' + game.stock[index]}>
            <Icon name={icon} />
            <strong>{game.stock[index]}</strong>
            <span className="hint" aria-hidden="true">{name}</span>
          </div>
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
            return <OfferTile key={offer.icon} offer={offer} reason={reason}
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
      <button className="exchange" type="button" aria-disabled="true">
        <Icon name="exchange" />
        <span>Kantor</span>
      </button>
    </aside>
  )
}
