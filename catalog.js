export const maps = [
  {id:'valley', name:'Đồng cỏ', boost:3, safe:9},
  {id:'reef', name:'Đảo san hô', boost:5, safe:2},
  {id:'bloom', name:'Hội hoa đào', boost:2, safe:7},
  {id:'nova', name:'Dải ngân hà', boost:8, safe:4}
]
export const mapFor = id => maps.find(m => m.id === id) || maps[0]
export const items = [
  {id:'original', slot:'hat', name:'Nguyên bản', price:0},
  {id:'crown', slot:'hat', name:'Vương miện', price:240},
  {id:'mage', slot:'hat', name:'Phù thủy', price:280},
  {id:'bunny', slot:'hat', name:'Thỏ sữa', price:180},
  {id:'plain', slot:'back', name:'Yên thường', price:0},
  {id:'wings', slot:'back', name:'Cánh mây', price:300},
  {id:'pack', slot:'back', name:'Ba lô ong', price:190},
  {id:'lotus', slot:'back', name:'Sen hồng', price:230},
  {id:'classic', slot:'trail', name:'Bụi vó', price:0},
  {id:'frost', slot:'trail', name:'Băng lam', price:180, colors:['#147cff','#55eaff','#fff','#afffff','#5567ff'], shape:3},
  {id:'comet', slot:'trail', name:'Sao băng', price:260, colors:['#ff5822','#ff9e00','#fffad4','#ffdb39','#ff5729'], shape:1},
  {id:'petal', slot:'trail', name:'Mưa hoa', price:220, colors:['#dd2582','#ff7eb0','#fff5e9','#ff97e0','#9d51e0'], shape:4},
  {id:'team', slot:'coat', name:'Áo đội', price:0},
  {id:'noel', slot:'coat', name:'Giáng sinh', price:0},
  {id:'tet', slot:'coat', name:'Áo Tết', price:0},
  {id:'melon', slot:'coat', name:'Dưa hấu', price:0},
  {id:'hero', slot:'coat', name:'Siêu nhân', price:0},
  {id:'ninja', slot:'coat', name:'Ninja', price:0},
  {id:'sailor', slot:'coat', name:'Thủy thủ', price:0},
  {id:'astro', slot:'coat', name:'Phi hành gia', price:0}
]
export const trails = items.filter(i => i.colors)
export const starter = () => ({coins:600, owned:[], gear:{coat:'team',hat:'original',back:'plain',trail:'classic'}})
export function outfit(wallet, id, buy) {
  const item = items.find(i => i.id === id)
  if (!item) return 'Không tìm thấy món đồ.'
  if (item.price && !wallet.owned.includes(id)) {
    if (!buy) return 'Bạn chưa sở hữu món này.'
    if (wallet.coins < item.price) return 'Bạn chưa đủ xu.'
    wallet.coins -= item.price
    wallet.owned.push(id)
  }
  wallet.gear[item.slot] = id
}
