import { expect, test } from '@playwright/test'

test('주문서 근거가 없으면 장바구니와 주문서 양쪽 탭에서 판정을 보류한다', async ({ page }) => {
  await page.goto('/#/COM-128/design')
  const order = page.locator('aside .between').filter({ hasText: '주문서 · 문구' }).locator('.badge')
  await expect(order).toHaveText('근거 부족')
  await page.getByRole('button', { name: '주문서', exact: true }).click()
  await expect(order).toHaveText('근거 부족')
  await expect(page.getByText('캡처 없음')).toBeVisible()
  await page.getByRole('button', { name: '장바구니', exact: true }).click()
  await page.getByRole('button', { name: '색상 수정 적용' }).click()
  await page.getByRole('button', { name: '디자인 재검증' }).click()
  await expect(page.getByText('수정 후 일치')).toBeVisible()
  await expect(order).toHaveText('근거 부족')
})

test('수정 적용 후에도 실제 DOM 강조색이 다르면 재검증을 통과하지 못한다', async ({ page }) => {
  await page.goto('/#/COM-128/design')
  await page.getByRole('button', { name: '색상 수정 적용' }).click()
  const actual = page.getByRole('figure').last().locator('[data-benefit]')
  const override = await page.addStyleTag({
    content: '.screens figure:last-child [data-benefit] { color: #686e79 !important; }',
  })
  await expect(actual).toHaveCSS('color', 'rgb(104, 110, 121)')
  const recheck = page.getByRole('button', { name: '디자인 재검증' })
  await recheck.click()
  await expect(page.getByRole('alert')).toContainText('재검증 실패')
  await expect(page.getByText('수정 후 일치')).toHaveCount(0)
  await override.evaluate((el) => {
    el.parentNode?.removeChild(el)
  })
  await expect(actual).toHaveCSS('color', 'rgb(200, 67, 9)')
  await recheck.click()
  await expect(page.getByText('수정 후 일치')).toBeVisible()
})
