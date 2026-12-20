<!-- PVP 简略计算：受击方 / 攻击方面板、修正开关、收益参考与对塔公式（基于第一套模型） -->
<template>
  <div class="pvp">
    <div class="pvp-grid pvp-grid--top">
      <el-card shadow="never" class="pvp-card">
        <template #header>
          <div class="pvp-head">
            <span class="pvp-title">受击方（目标）</span>
            <span class="pvp-sub">面板数值 + 下方含加成最终值</span>
          </div>
        </template>
        <div class="pvp-fields">
          <label v-for="f in PVP_TARGET_FIELDS" :key="f.key" class="pvp-field">
            <span>{{ f.label }}</span>
            <el-input-number
              :model-value="showField(f)"
              :controls="false"
              :min="0"
              size="small"
              class="pvp-input"
              @update:model-value="(v: number | undefined | null) => setField(f, v)"
            />
          </label>
        </div>
        <div class="pvp-chips">
          <span
            >气血 <b>{{ fmtScore(r.target.hp) }}</b></span
          >
          <span
            >会抗 <b>{{ fmtScore(r.target.resist) }}</b></span
          >
          <span
            >防御 <b>{{ fmtScore(r.target.defense) }}</b></span
          >
          <span
            >抵御 <b>{{ fmtScore(r.target.block) }}</b></span
          >
        </div>
      </el-card>

      <el-card shadow="never" class="pvp-card">
        <template #header>
          <div class="pvp-head">
            <span class="pvp-title">攻击方</span>
            <span class="pvp-sub">裸面板跟随第一套模型（高级设置可改）</span>
          </div>
        </template>
        <div class="pvp-fields">
          <label class="pvp-field">
            <span>{{ critDamageField.label }}</span>
            <div class="pvp-pct">
              <el-input-number
                :model-value="showField(critDamageField)"
                :controls="false"
                :min="0"
                size="small"
                class="pvp-input"
                @update:model-value="(v: number | undefined | null) => setField(critDamageField, v)"
              />
              <em>%</em>
            </div>
          </label>
        </div>
        <div class="pvp-stats pvp-stats--3">
          <div class="pvp-stat">
            <span>最终攻击</span><b>{{ fmtScore(r.attacker.attack) }}</b>
          </div>
          <div class="pvp-stat">
            <span>最终会心</span><b>{{ fmtScore(r.attacker.crit) }}</b>
          </div>
          <div class="pvp-stat">
            <span>最终破防</span><b>{{ fmtScore(r.attacker.defenseBreak) }}</b>
          </div>
          <div class="pvp-stat">
            <span>最终流派克制</span><b>{{ fmtScore(r.attacker.mastery) }}</b>
          </div>
          <div class="pvp-stat">
            <span>%流派克制</span><b>{{ fmtPercent(r.attacker.masteryPct) }}</b>
          </div>
          <div class="pvp-stat">
            <span>剩余攻克</span><b>{{ fmtScore(r.attacker.remainingAttack) }}</b>
          </div>
        </div>
      </el-card>
    </div>

    <div class="pvp-grid pvp-grid--mid">
      <el-card shadow="never" class="pvp-card">
        <template #header>
          <div class="pvp-head">
            <span class="pvp-title">修正与穿透</span><span class="pvp-sub">会心 / 防御换算</span>
          </div>
        </template>
        <div class="pvp-fields pvp-fields--wrap">
          <label v-for="f in modifierBools" :key="f.key" class="pvp-field pvp-field--switch">
            <span>{{ f.label }}</span>
            <el-switch
              :model-value="pvp[f.key] === '有'"
              size="small"
              @update:model-value="(v: boolean | string | number) => setBool(f.key, !!v)"
            />
          </label>
          <label class="pvp-field">
            <span>{{ bladeField.label }}</span>
            <div class="pvp-pct">
              <el-input-number
                :model-value="showField(bladeField)"
                :controls="false"
                :min="0"
                size="small"
                class="pvp-input"
                @update:model-value="(v: number | undefined | null) => setField(bladeField, v)"
              />
              <em>%</em>
            </div>
          </label>
        </div>
        <div class="pvp-stats pvp-stats--2">
          <div class="pvp-stat">
            <span>剩余会心</span><b>{{ fmtScore(p.remainingCrit) }}</b>
          </div>
          <div class="pvp-stat">
            <span>剩余防御</span><b>{{ fmtScore(p.remainingDefense) }}</b>
          </div>
          <div class="pvp-stat">
            <span>会心率（原 → 新）</span><b>{{ fmtPercent(p.oldCritRate) }} → {{ fmtPercent(p.newCritRate) }}</b>
          </div>
          <div class="pvp-stat">
            <span>防御减免（原 → 新）</span><b>{{ fmtPercent(p.oldDefReduce) }} → {{ fmtPercent(p.newDefReduce) }}</b>
          </div>
          <div class="pvp-stat">
            <span>防御穿透率（原 → 新）</span>
            <b>{{ fmtPercent(p.oldDefPierce) }} → {{ fmtPercent(p.newDefPierce) }}</b>
          </div>
          <div class="pvp-stat">
            <span>会抗减伤率</span><b>{{ fmtPercent(p.critReduction) }}</b>
          </div>
          <div class="pvp-stat">
            <span>防御减伤率</span><b>{{ fmtPercent(p.defensePierceGain) }}</b>
          </div>
          <div class="pvp-stat">
            <span>会心增伤（原 → 新）</span><b>{{ fmtPercent(p.oldCritAmp) }} → {{ fmtPercent(p.newCritAmp) }}</b>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="pvp-card">
        <template #header>
          <div class="pvp-head"><span class="pvp-title">收益参考</span><span class="pvp-sub">数值 → 收益</span></div>
        </template>
        <div class="pvp-gains">
          <label v-for="(f, idx) in gainRows" :key="f.key" class="pvp-gain-row">
            <span class="pvp-gain-row__label">{{ f.label }}</span>
            <div class="pvp-pct">
              <el-input-number
                :model-value="showField(f)"
                :controls="false"
                :min="0"
                size="small"
                class="pvp-input"
                @update:model-value="(v: number | undefined | null) => setField(f, v)"
              />
              <em v-if="f.kind === 'pct'">%</em>
            </div>
            <b class="pvp-gain-row__val">{{ fmtPercent(r.gains[idx]?.gain) }}</b>
          </label>
        </div>
        <div class="pvp-coefs">
          <label v-for="f in coefFields" :key="f.key" class="pvp-field">
            <span>{{ f.label }}</span>
            <el-input-number
              :model-value="showField(f)"
              :controls="false"
              :min="0"
              size="small"
              class="pvp-input"
              @update:model-value="(v: number | undefined | null) => setField(f, v)"
            />
          </label>
        </div>
        <div class="pvp-formulas">
          <div v-for="f in r.formulas" :key="f.key" class="pvp-formula">
            <span>{{ f.label }}</span>
            <b>{{ fmtPercent(f.value) }}</b>
          </div>
        </div>
      </el-card>
    </div>

    <el-collapse class="pvp-mean">
      <el-collapse-item name="mean" title="词条均值档位（计入面板加成，与内功评级模型共用）">
        <div class="pvp-mean__grid">
          <div>
            <p class="pvp-mean__title">拆塔侧均值词条</p>
            <div class="pvp-mean__fields">
              <label v-for="f in PVP_MEAN_DEFENDER_FIELDS" :key="f.key" class="pvp-field">
                <span>{{ f.label }}</span>
                <el-input-number
                  :model-value="showField(f)"
                  :controls="false"
                  :min="0"
                  size="small"
                  class="pvp-input pvp-input--sm"
                  @update:model-value="(v: number | undefined | null) => setField(f, v)"
                />
              </label>
            </div>
          </div>
          <div>
            <p class="pvp-mean__title">攻击方词条</p>
            <div class="pvp-mean__fields">
              <label v-for="f in PVP_MEAN_ATTACKER_FIELDS" :key="f.key" class="pvp-field">
                <span>{{ f.label }}</span>
                <el-input-number
                  :model-value="showField(f)"
                  :controls="false"
                  :min="0"
                  size="small"
                  class="pvp-input pvp-input--sm"
                  @update:model-value="(v: number | undefined | null) => setField(f, v)"
                />
              </label>
            </div>
          </div>
        </div>
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import {
  PVP_ATTACKER_FIELDS,
  PVP_GAIN_FIELDS,
  PVP_MEAN_ATTACKER_FIELDS,
  PVP_MEAN_DEFENDER_FIELDS,
  PVP_MODIFIER_FIELDS,
  PVP_TARGET_FIELDS,
  type PvpFieldDef,
  type PvpInputs,
  type PvpResult,
} from '@/utils/innerCalc'
import { fmtPercent, fmtScore } from './format'

const pvp = defineModel<PvpInputs>('pvp', { required: true })
const props = defineProps<{ result: PvpResult }>()

const r = computed(() => props.result)
const p = computed(() => props.result.penetration)
const critDamageField = PVP_ATTACKER_FIELDS[0]
const modifierBools = PVP_MODIFIER_FIELDS.filter((f) => f.kind === 'bool')
const bladeField = PVP_MODIFIER_FIELDS.find((f) => f.key === 'bladeCoverage') as PvpFieldDef
const gainRows = PVP_GAIN_FIELDS.filter((f) => f.cell.startsWith('H'))
const coefFields = PVP_GAIN_FIELDS.filter((f) => !f.cell.startsWith('H'))

function showField(f: PvpFieldDef): number {
  const raw = Number(pvp.value[f.key] ?? 0)
  return f.kind === 'pct' ? Math.round(raw * 100 * 1e6) / 1e6 : raw
}

function setField(f: PvpFieldDef, value?: number | null) {
  const raw = value ?? 0
  pvp.value[f.key] = f.kind === 'pct' ? Number((raw / 100).toPrecision(12)) : raw
}

function setBool(key: string, on: boolean) {
  pvp.value[key] = on ? '有' : '无'
}
</script>

<style scoped src="./pvpPanel.css"></style>
