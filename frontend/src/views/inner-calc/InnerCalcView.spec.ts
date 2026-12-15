/**
 * 内功评级页组件测试：真实挂载页面（Element Plus 全量插件），
 * 验证默认评分渲染、改词条数值后实时重算、恢复默认按钮。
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

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.replaceChildren()
})

describe('InnerCalcView', () => {
  it('渲染标题、版本号与默认两套评分', async () => {
    mountView()
    await flushPromises()
    const text = document.body.textContent || ''
    expect(text).toContain('内功评级')
    expect(text).toContain('v4.2.2.1')
    expect(text).toContain('8,117')
    expect(text).toContain('7,038')
    expect(text).toContain('拆之巅、傲世间')
    expect(text).toContain('空拆评分')
    expect(text).toContain('武蕴灵窍计算')
    expect(text).toContain('2,777')
    expect(text).toContain('2,040')
    expect(text).toContain('怒浪惊涛（纯对单）')
  })

  it('修改第一套攻击词条数值后，页面评分实时重算', async () => {
    mountView()
    await flushPromises()
    const inputs = Array.from(document.body.querySelectorAll<HTMLInputElement>('.affix-row__input input'))
    expect(inputs.length).toBeGreaterThanOrEqual(18)
    await typeInto(inputs[0], '600')
    const text = document.body.textContent || ''
    expect(text).toContain('8,862')
    expect(text).not.toContain('8,117')
  })

  it('「恢复表内默认」把修改过的输入还原', async () => {
    mountView()
    await flushPromises()
    const inputs = Array.from(document.body.querySelectorAll<HTMLInputElement>('.affix-row__input input'))
    await typeInto(inputs[0], '600')
    expect(document.body.textContent || '').toContain('8,862')

    const resetBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent || '').includes('恢复表内默认'),
    )
    if (!resetBtn) throw new Error('未找到「恢复表内默认」按钮')
    resetBtn.click()
    await flushPromises()
    const text = document.body.textContent || ''
    expect(text).toContain('8,117')
    expect(text).not.toContain('8,862')
  })

  it('修改武蕴灵窍消耗点后，灵窍与增伤类评分实时更新', async () => {
    mountView()
    await flushPromises()
    const wyInputs = Array.from(document.body.querySelectorAll<HTMLInputElement>('.wy-input__num input'))
    expect(wyInputs.length).toBe(19)
    const points = wyInputs.find((el) => el.value === '78')
    if (!points) throw new Error('未找到「武蕴点」输入框（默认 78）')
    await typeInto(points, '100')
    const text = document.body.textContent || ''
    // 每点 +0.1% → 100 点得 1,000 分；百战魂受 1+G67+G68 稀释：842 → 835
    expect(text).toContain('1,000')
    expect(text).toContain('835')
  })
})
