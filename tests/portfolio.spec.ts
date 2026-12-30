import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'

test('단일 HTML을 오프라인으로 열어 아키텍처와 직접 만든 스킬, 검토서를 확인한다', async ({
  page,
  context,
}) => {
  await context.setOffline(true)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push('remote')
  })
  await page.goto(pathToFileURL(resolve('dist/index.html')).href)
  await page.getByRole('combobox').selectOption('COM-135')
  await page.getByText('아키텍처 보기').click()
  await page.getByText('개발자 상세').click()
  await expect(page.getByText('상태와 실행 경계')).toBeVisible()
  await page.getByText('AI 워크플로우 보기').click()
  for (const [name, key] of [
    ['정책 문서화', 'policy-documentation'],
    ['정책 포털 갱신', 'policy-portal'],
    ['디자인 포털 갱신', 'design-portal'],
    ['스프린트 조율', 'run-sprint'],
  ]) {
    await page.getByRole('button', { name: new RegExp(name) }).click()
    await expect(page.locator('.skill-code')).toHaveText(key)
  }
  await page.getByRole('button', { name: '스프린트 검토서 생성' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: '검토서 저장' }).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe('COM-135-sprint.md')
  const content = await readFile(await file.path(), 'utf8')
  expect(content).toContain('COM-135 → POL-036 → UI-052')
  expect(content).not.toContain('COM-128')
  expect(errors).toEqual([])
})

test('좁은 모바일, 태블릿, 데스크톱의 모든 경로에서 본문이 화면 안에 들어온다', async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    for (const route of [
      'home',
      'policy',
      'design',
      'build',
      'farm',
      'report',
      'architecture',
      'ios',
      'sprint',
      'agent',
      'case',
    ]) {
      await page.goto('/#/COM-135/' + route)
      await page.waitForFunction(
        (route) =>
          document.title
            .toLowerCase()
            .includes(
              ({ home: 'relay', agent: 'ai workflow', build: 'development' } as Record<string, string>)[
                route
              ] ?? route,
            ),
        route,
      )
      await page.evaluate(() => document.fonts.ready)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        route + ' at ' + width,
      ).toBeLessThanOrEqual(width)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }
  }
})

test('주문서로 복귀해 재실행한 뒤에만 주문서 근거가 생기고 티켓을 초기화하면 사라진다', async ({ page }) => {
  await page.goto('/#/COM-142/farm')
  await page.getByRole('button', { name: '복귀 실행' }).click()
  await page.getByRole('button', { name: '테스트 실행' }).click()
  await page.getByRole('link', { name: 'Design Portal', exact: true }).click()
  await page.getByRole('button', { name: '주문서', exact: true }).click()
  await expect(page.getByText('QA-04에서 관측한', { exact: false })).toBeVisible({ timeout: 10000 })
  await page.getByRole('button', { name: '현재 티켓 초기화' }).click()
  await page.getByRole('button', { name: '초기화', exact: true }).click()
  await expect(page.getByText('근거 부족', { exact: true })).toBeVisible()
})
