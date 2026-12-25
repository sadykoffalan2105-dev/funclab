/** Data of the author. Empty fields are not shown on the site. Fill them in before the defence. */
export const AUTHOR = {
  name: { uz: '', ru: '' },          // F.I.Sh. / ФИО
  supervisor: { uz: '', ru: '' },    // ilmiy rahbar / научный руководитель
  institution: { uz: '', ru: '' },   // muassasa / организация
  specialty: { uz: '', ru: '' },     // ixtisoslik shifri / шифр специальности
  contact: ''
}
/** address of the published site: printed sheets and QR codes use it when the page is opened from a file or localhost */
export const SITE = 'https://sadykoffalan2105-dev.github.io/funclab/'
/** levels of mastery, percent */
export const LEVELS = { high: 80, mid: 50 }
/** Open message servers of the live quiz. One that answers is enough; the messages are encrypted. A school may put the address of its own server here. */
export const LIVE = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker-cn.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt']
