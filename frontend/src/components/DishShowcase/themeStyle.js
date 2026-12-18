import originals from '../../assets/images/dish-engravings.webp'
import additions from '../../assets/images/menu-engravings.webp'

const themes = {
  'tonkotsu-ramen': [0, '#b87820'],
  'yuzu-tea': [1, '#e1ae21'],
  'pork-bao': [2, '#c58a63'],
  'chicken-yakitori': [3, '#d04915'],
  'tuna-tataki': [4, '#177ea9'],
  'matcha-ice-cream': [5, '#87b031'],
  'shrimp-udon': [6, '#d96636'],
  'teriyaki-salmon': [7, '#098889'],
  'mango-sticky-rice': [8, '#e7941e'],
  'chicken-gyoza': [9, '#b89b44'],
  'salmon-nigiri': [10, '#c35945'],
  'tom-yum': [12, '#d75d21'],
  'philadelphia-rolls': [13, '#d68261'],
  'chicken-katsu': [14, '#d68d21'],
  'takoyaki': [15, '#cf465d'],
  'lime-cola': [16, '#a46036'],
  'sencha': [17, '#89b534'],
  'strawberry-matcha': [18, '#ae605c'],
  'passionfruit-lemonade': [19, '#efac14'],
  'pale-lager': [20, '#e1a632'],
  'junmai-sake': [21, '#85a2ac'],
  'sakura-spritz': [22, '#df7292'],
  'lychee-martini': [23, '#da8d73'],
}

export function themeStyle(id) {
  const [cell, glow] = themes[id] ?? [11, '#48786c']
  return {
    '--glow': glow,
    '--sheet': `url("${cell < 12 ? originals : additions}")`,
    '--position': `${(cell % 3) * 50}% ${Math.floor(cell % 12 / 3) * 100 / 3}%`,
  }
}
