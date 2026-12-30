import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

for (const width of [320, 390, 980, 1350]) {
  test('키보드 모형과 시뮬레이터 근거를 오프라인에서 구분한다 · ' + width, async ({ page, context }) => {
    await context.setOffline(true)
    await page.setViewportSize({ width, height: 920 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL(resolve('dist/index.html')).href)
    await page.getByRole('link', { name: 'SwiftUI 채팅 사례' }).click()
    await expect(page.locator('.capture-grid img')).toHaveCount(3)
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page
        .locator('.capture-grid img')
        .evaluateAll((images) => images.every((i) => (i as HTMLImageElement).naturalWidth > 500)),
    ).toBeTruthy()
    for (const [key, visible] of [
      ['', true],
      ['키보드 숨기기', false],
      ['키보드 표시하기', true],
      ['높은 키보드', true],
    ] as const) {
      if (key) await page.getByRole('button', { name: key }).click()
      const readings = await page.locator('.chat-phone').evaluateAll((phones) =>
        phones.map((p) => {
          const rect = (selector: string) => p.querySelector(selector)!.getBoundingClientRect()
          const viewport = rect('.chat-viewport')
          const edge = rect('.soft-keys').top
          const last = [...p.querySelectorAll('.bubble')].at(-1)!.getBoundingClientRect()
          return {
            input: rect('.composer').bottom <= edge + 1,
            above: last.bottom <= edge + 1 && last.top >= viewport.top,
          }
        }),
      )
      expect(readings).toEqual([
        { input: !visible, above: !visible },
        { input: true, above: true },
      ])
    }
  })
}
