/**
 * 内功评级页组件测试：真实挂载页面（Element Plus 全量插件），
 * 验证版本切换、默认评分渲染、改词条数值后实时重算、恢复默认按钮与武蕴灵窍联动。
 */
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { afterEach, describe, expect, it } from 'vitest'

import InnerCalcView from './InnerCalcView.vue'

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver

let wrapper: ReturnType<typeof mount> | undefined

function mountView() {
  wrapper = mount(InnerCalcView, { global: { plugins: [ElementPlus] }, attachTo: document.body })
  return wrapper
}

async function typeInto(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new FocusEvent('blur', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await flushPromises()
}

async function switchVariant(value: string) {
  const radios = Array.from(document.body.querySelectorAll<HTMLInputElement>('input[type="radio"]'))
  const radio = radios.find((r) => r.value === value)
  if (!radio) throw new Error(`未找到版本单选框 ${value}`)
  radio.click()
  await flushPromises()
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.replaceChildren()
})

describe('InnerCalcView', () => {
  it('渲染版本切换、默认常规版评分与两套武蕴灵窍区块', async () => {
    mountView()
    await flushPromises()
    const text = document.body.textContent || ''
    expect(text).toContain('内功评级')
    expect(text).toContain('v4.2.2.2')
    expect(text).toContain('常规版')
    expect(text).toContain('潮光特供版')
    expect(text).toContain('6,701')
    expect(text).toContain('6,811')
    expect(text).toContain('5,499')
    expect(text).toContain('6,383')
    expect(text).toContain('盼之吧没开玩笑')
    expect(text).toContain('饮水机管理员')
    expect(text).toContain('空拆评分')
    expect(text).toContain('武蕴灵窍')
    expect(text).toContain('怒浪惊涛（纯对单）')
    expect(document.body.querySelectorAll('.wuyun-card')).toHaveLength(2)
  })

  it('切换到潮光特供版后按该版默认重算（第一套抗拆、第二套空拆）', async () => {
    mountView()
    await flushPromises()
    await switchVariant('chaoguang')
    const text = document.body.textContent || ''
    expect(text).toContain('潮光特供版')
    expect(text).toContain('7,448')
    expect(text).toContain('合格塔兵')
    expect(text).toContain('6,247')
    expect(text).toContain('3,000')
    expect(text).toContain('第二套 · 空拆评分')
    expect(text).not.toContain('6,701')
    expect(text).not.toContain('6,811')

    await switchVariant('regular')
    const back = document.body.textContent || ''
    expect(back).toContain('6,701')
    expect(back).toContain('6,811')
    expect(back).not.toContain('7,448')
  })

  it('修改第一套攻击词条数值后，页面评分实时重算', async () => {
    mountView()
    await flushPromises()
    const inputs = Array.from(document.body.querySelectorAll<HTMLInputElement>('.affix-row__input input'))
    expect(inputs.length).toBeGreaterThanOrEqual(18)
    await typeInto(inputs[0], '600')
    const text = document.body.textContent || ''
    expect(text).toContain('8,069')
    expect(text).not.toContain('6,701')
  })

  it('「恢复表内默认」把修改过的输入还原', async () => {
    mountView()
    await flushPromises()
    const inputs = Array.from(document.body.querySelectorAll<HTMLInputElement>('.affix-row__input input'))
    await typeInto(inputs[0], '600')
    expect(document.body.textContent || '').toContain('8,069')

    const resetBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent || '').includes('恢复表内默认'),
    )
    if (!resetBtn) throw new Error('未找到「恢复表内默认」按钮')
    resetBtn.click()
    await flushPromises()
    const text = document.body.textContent || ''
    expect(text).toContain('6,701')
    expect(text).not.toContain('8,069')
  })

  it('修改第一套武蕴灵窍消耗点后，该套增伤类评分实时更新', async () => {
    mountView()
    await flushPromises()
    const cards = Array.from(document.body.querySelectorAll('.wuyun-card'))
    expect(cards).toHaveLength(2)
    const wyInputs = Array.from(cards[0].querySelectorAll<HTMLInputElement>('.wy-input__num input'))
    expect(wyInputs).toHaveLength(20)
    const points = wyInputs.find((el) => el.value === '86')
    if (!points) throw new Error('未找到「武蕴点」输入框（默认 86）')
    await typeInto(points, '100')
    const text = document.body.textContent || ''
    // 每点 +0.1% → 100 点得 1,000 分；百战魂受 1+G68+G69 稀释（默认 686 → 683）
    expect(text).toContain('1,000')
    expect(text).toContain('683')
  })
})
