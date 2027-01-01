import { Icon, type IconName } from './Icons'
import './ControlPanel.css'

const resources = [
  { icon: 'minerals', name: 'Minerały', amount: 1 },
  { icon: 'food', name: 'Żywność', amount: 2 },
  { icon: 'oxygen', name: 'Tlen', amount: 4 },
] as const

type Offer = {
  icon: IconName
  name: string
  shortName?: string
  cost: [minerals: number, food: number, oxygen: number]
}

const buildings: Offer[] = [
  { icon: 'base', name: 'Baza', cost: [3, 3, 3] },
  { icon: 'air', name: 'Stacja wytwarzania powietrza', cost: [2, 2, 0] },
  { icon: 'farm', name: 'Farma – stacja wytwarzania żywności', cost: [2, 0, 2] },
  { icon: 'mine', name: 'Kopalnia', cost: [0, 2, 2] },
]

const missions: Offer[] = [
  { icon: 'peace', name: 'Misja pokojowa', shortName: 'Pokojowa', cost: [0, 1, 3] },
  { icon: 'offensive', name: 'Misja zaczepna', shortName: 'Zaczepna', cost: [3, 1, 0] },
]

function OfferTile({ offer }: { offer: Offer }) {
  const { icon, name, shortName, cost } = offer
  const price = resources.flatMap((resource, i) =>
    cost[i] ? [{ ...resource, amount: cost[i] }] : [],
  )
  const label = price.map(item => item.name + ' ' + item.amount).join(', ')
  return (
    <button className="offer" type="button" aria-disabled="true" aria-label={name + '. ' + label}>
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
      <span className="hint" aria-hidden="true">{name}</span>
    </button>
  )
}

export default function ControlPanel() {
  return (
    <aside className="panel" aria-label="Panel kolonii">
      <section className="inventory" aria-label="Zasoby">
        {resources.map(({ icon, name, amount }) => (
          <div className={'card ' + icon} key={icon} tabIndex={0} role="img"
            aria-label={name + ' ' + amount}>
            <Icon name={icon} />
            <strong>{amount}</strong>
            <span className="hint" aria-hidden="true">{name}</span>
          </div>
        ))}
      </section>
      <section className="construction" aria-label="Budownictwo">
        <h2>Buduj</h2>
        <div className="offers">
          {buildings.map(offer => <OfferTile key={offer.icon} offer={offer} />)}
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
