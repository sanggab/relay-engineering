import { tickets } from '../../../src/engine'
import { startSession } from '../../../src/session'
import { sprintDocument } from '../../../src/sprint'

const [id, ...extra] = process.argv.slice(2)
const ticket = tickets.find(t => t.id === id)
if (!ticket || extra.length) {
  console.error('가상 티켓 ID 하나를 지정하세요. ' + tickets.map(t => t.id).join(' / '))
  process.exitCode = 1
} else {
  process.stdout.write(sprintDocument(startSession(ticket)))
}
