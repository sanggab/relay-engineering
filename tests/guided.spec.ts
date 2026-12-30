import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

async function checkLayout(page: Page, stage: string) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready
    const width = document.documentElement.clientWidth
    const outside = Array.from(
      document.querySelectorAll('main button,main a,main select,main textarea,main pre'),
    )
      .filter((node) => {
        const rect = node.getBoundingClientRect()
        return rect.width && (rect.left < -1 || rect.right > width + 1)
      })
      .map((node) => node.getAttribute('aria-label') || node.textContent?.trim().slice(0, 40))
    if (document.documentElement.scrollWidth > width) outside.push('본문')
    return outside
  })
  expect(overflow, stage + ' 가로 넘침').toEqual([])
}

async function download(page: Page, button: string, filename: string) {
  const ready = page.waitForEvent('download')
  await page.getByRole('button', { name: button, exact: true }).click()
  const file = await ready
  expect(file.suggestedFilename()).toBe(filename)
  return readFile(await file.path(), 'utf8')
}

for (const width of [1280, 320]) {
  test(
    '가상 일감 접수부터 실패 복구와 최종 문서 저장까지 오프라인에서 진행한다 · ' + width + 'px',
    async ({ page, context }) => {
      await page.setViewportSize({ width, height: 800 })
      await context.setOffline(true)
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('request', (request) => {
        if (/^https?:/.test(request.url())) errors.push('외부 요청')
      })
      await page.goto(pathToFileURL(resolve('dist/index.html')).href + '#/COM-128/home')
      await page.getByRole('link', { name: '신규 일감 체험하기' }).click()
      const app = page.getByRole('article')
      const button = (name: string) => app.getByRole('button', { name, exact: true })
      const ticket = page.getByRole('combobox', { name: '가상 업무 티켓 선택' })
      const history = app.getByRole('combobox', { name: '모의 실행 이력' })
      const step = async (number: number, name: string) => {
        const heading = number + '. ' + name
        await expect(app.getByRole('heading', { level: 2, name: heading, exact: true })).toBeVisible()
        await expect(app.locator('li[aria-current="step"]')).toContainText(name)
        await expect(app.locator('li.done')).toHaveCount(number - 1)
        await checkLayout(page, heading)
      }

      await step(1, '일감 접수')
      await expect(app).toContainText('가상 일감 LAB-128')
      await expect(history).toHaveCount(0)
      await button('일감 등록 · 분석 시작').click()
      await step(2, '정책 비교')
      await expect(app).toContainText('POL-021')
      await expect(app).toContainText('50,000원 이상')
      await expect(app).toContainText('30,000원 이상')
      await button('조건 확정 · 정책 저장 승인').click()
      await step(3, '화면 범위')
      await expect(app).toContainText('POL-021 v2 → UI-041')
      for (const name of ['장바구니 모의 화면', '주문서 모의 화면']) {
        await expect(app.getByRole('group', { name })).toContainText('무료배송 적용')
      }
      await button('두 화면과 검증 조건 고정').click()
      await step(4, '개발 계획')
      await expect(app).toContainText('total > minimum')
      await button('계획 승인 · 가상 후보 준비').click()
      await step(5, '시나리오 검토')
      const editor = app.getByRole('textbox', { name: '검토할 YAML' })
      await expect(editor).toHaveCount(0)
      await button('AI 초안 생성').click()
      const raw = await editor.inputValue()
      await editor.fill('')
      await expect(editor).toHaveValue('')
      await expect(button('YAML 검토 승인')).toBeDisabled()
      await button('초안 복구').click()
      await expect(editor).toHaveValue(raw)
      for (const key of ['LAB-128', 'POL-021', 'UI-041', 'QA-04', 'requires: QA-03'])
        expect(raw).toContain(key)
      await editor.fill(raw.replace('QA-02', 'QA-99'))
      await expect(app.getByRole('alert')).toBeVisible()
      await expect(button('YAML 검토 승인')).toBeDisabled()
      await checkLayout(page, '잘못된 YAML')
      await button('초안 복구').click()
      await expect(editor).toHaveValue(raw)
      const reviewed = '# local-review-note\n' + raw
      await editor.fill(reviewed)
      await expect(button('YAML 검토 승인')).toBeEnabled()
      await button('YAML 검토 승인').click()
      await step(6, '기기 테스트')
      const start = button('모의 실행 승인 · 테스트 시작')
      await expect(start).toHaveCount(0)
      await button('가상 기기 연결').click()
      await expect(start).toBeEnabled()
      await checkLayout(page, '기기 연결')
      await start.click()
      await expect(app.getByRole('progressbar', { name: '모의 검사 진행률' })).toBeVisible()
      await expect(page.getByRole('button', { name: '현재 티켓 초기화' })).toBeDisabled()
      await checkLayout(page, '첫 실행')
      await step(7, '수정과 재검증')
      await expect(history).toHaveValue('R-01')
      await expect(history.locator('option')).toHaveCount(1)
      await expect(app.locator('.evidence')).toContainText('배송비 3,000원')
      for (const [name, detail] of [
        [/QA-02.*실패/, '기대값 불일치'],
        [/QA-03.*차단/, '진입 조건 불일치'],
        [/QA-04.*미실행/, '캡처 없음'],
      ] as const) {
        await app.getByRole('button', { name }).click()
        await expect(app.locator('.evidence')).toContainText(detail)
        await checkLayout(page, detail)
      }
      const retry = button('같은 YAML로 전체 재실행')
      const clean = button('모의 데이터 정리 확인')
      const finish = button('인계 확인 · 문서 생성')
      await expect(retry).toBeDisabled()
      await expect(clean).toHaveCount(0)
      await expect(finish).toHaveCount(0)
      expect(await download(page, '실행한 YAML 저장', 'LAB-128-R-01.yaml')).toBe(reviewed)
      const first = await download(page, '현재 QA 기록 저장', 'LAB-128-observations.md')
      expect(first).toContain('QA-02 실패')
      expect(first).toContain('QA-03 차단')
      expect(first).toContain('QA-04 미실행')
      expect(first).not.toContain('R-02')

      await ticket.selectOption('COM-135')
      await step(1, '일감 접수')
      await expect(app).toContainText('가상 일감 LAB-135')
      await expect(history).toHaveCount(0)
      await button('일감 등록 · 분석 시작').click()
      await step(2, '정책 비교')
      await expect(app).toContainText('POL-036')
      await ticket.selectOption('COM-128')
      await step(7, '수정과 재검증')
      await expect(history).toHaveValue('R-01')
      await button('수정 승인 · 2.4.1 설치').click()
      await button('화면 재검증').click()
      await expect(app).toContainText('문구와 색상 일치')
      await expect(clean).toHaveCount(0)
      await retry.click()
      await expect(history).toHaveValue('R-02')
      await expect(app.locator('.counts')).toContainText('성공 2')
      await expect(app.locator('.counts')).toContainText('차단 1')
      await expect(clean).toHaveCount(0)
      await checkLayout(page, '주문서 복귀 전 재검증')
      await button('주문서 복귀').click()
      await expect(app.getByRole('status')).toContainText('재실행 필요')
      await retry.click()
      await expect(history).toHaveValue('R-03')
      await expect(app.locator('.counts')).toContainText('성공 4')
      await expect(app.locator('.results-title')).toContainText('주문서 문구 일치')
      await expect(history.locator('option')).toHaveCount(3)
      await history.selectOption('R-01')
      await expect(app.locator('.counts')).toContainText('실패 1')
      await history.selectOption('R-03')
      expect(await download(page, '실행한 YAML 저장', 'LAB-128-R-03.yaml')).toBe(reviewed)
      await expect(finish).toHaveCount(0)
      await clean.click()
      await expect(retry).toHaveCount(0)
      await checkLayout(page, '모의 데이터 정리')
      await finish.click()
      await step(8, '최종 문서')
      const documents: string[] = []
      for (const [tab, text] of [
        ['정책', 'AC-2'],
        ['디자인 명세', '#C84309'],
        ['QA 결과', 'QA-04 성공'],
      ]) {
        await button(tab).click()
        await expect(button(tab)).toHaveAttribute('aria-pressed', 'true')
        const record = app.locator('.handoff')
        await expect(record).toContainText(text)
        await expect(record).toContainText('LAB-128 → POL-021 v2 → UI-041')
        documents.push(await record.innerText())
        await checkLayout(page, tab)
      }
      const combined = await download(page, '통합 문서 저장', 'LAB-128-handoff.md')
      expect(combined).toBe(documents.join('\n\n---\n\n'))
      for (const evidence of [
        'F-R-01 / D-R-01',
        'F-R-02 / D-R-02',
        'F-R-03 / D-R-03',
        'QA-02 실패',
        'QA-03 차단',
        'QA-04 미실행',
        '가상 데이터 정리 확인',
        '미검증',
      ]) {
        expect(combined).toContain(evidence)
      }
      expect(combined).not.toMatch(/LAB-135|POL-036|local-review-note|초기 예시/)
      await page.getByRole('button', { name: '현재 티켓 초기화' }).click()
      await page.getByRole('dialog').getByRole('button', { name: '초기화', exact: true }).click()
      await step(1, '일감 접수')
      await ticket.selectOption('COM-135')
      await step(2, '정책 비교')
      expect(errors).toEqual([])
    },
  )
}
