<script lang="ts">
	import X from 'lucide-svelte/icons/x';
	import type { AudienceRule, RuleField, RuleOperator } from '$lib/types';
	import { OPERATOR_LABELS, RULE_FIELDS, ruleMatchCount } from '$lib/data/audience-engine';
	import { employees } from '$lib/data/employees';
	import { Input } from '$lib/components/ui/input';
	import MultiSelect from './multi-select.svelte';
	import ManagerPicker from './manager-picker.svelte';
	import { enumOptions, FIELD_ORDER, isMulti, selectClass, setField, setOperator } from './shared';

	let { rule, onremove }: { rule: AudienceRule; onremove: () => void } = $props();

	const meta = $derived(RULE_FIELDS[rule.field]);
	const groups = [...new Set(FIELD_ORDER.map((f) => f.group))];
	const options = $derived(meta.type === 'enum' ? enumOptions(rule.field) : []);
	const matches = $derived(ruleMatchCount(rule, employees));
	const noValue = $derived(['is_empty', 'is_not_empty', 'is_true', 'is_false'].includes(rule.operator));
</script>

<div class="group/rule flex flex-wrap items-center gap-1.5 rounded-md border bg-background p-1.5">
	<select
		class="{selectClass} max-w-[220px] font-medium"
		aria-label="Attribute"
		value={rule.field}
		onchange={(e) => setField(rule, e.currentTarget.value as RuleField)}
	>
		{#each groups as g (g)}
			<optgroup label={g}>
				{#each FIELD_ORDER.filter((f) => f.group === g) as f (f.field)}
					<option value={f.field}>{f.label}</option>
				{/each}
			</optgroup>
		{/each}
	</select>

	{#if meta.operators.length > 1}
		<select
			class="{selectClass} text-muted-foreground"
			aria-label="Operator"
			value={rule.operator}
			onchange={(e) => setOperator(rule, e.currentTarget.value as RuleOperator)}
		>
			{#each meta.operators as op (op)}
				<option value={op}>{OPERATOR_LABELS[op]}</option>
			{/each}
		</select>
	{/if}

	{#if !noValue}
		<div class="min-w-0 max-w-full">
			{#if meta.type === 'person'}
				<ManagerPicker value={typeof rule.value === 'string' ? rule.value : null} onchange={(id) => (rule.value = id)} />
			{:else if meta.type === 'enum' && isMulti(rule.operator)}
				<MultiSelect
					{options}
					value={Array.isArray(rule.value) ? rule.value : []}
					onchange={(v) => (rule.value = v)}
					placeholder={`Choose ${meta.label.toLowerCase()}…`}
				/>
			{:else if meta.type === 'enum' && rule.operator !== 'contains'}
				<select
					class="{selectClass} max-w-[240px]"
					aria-label="Value"
					value={String(rule.value ?? '')}
					onchange={(e) => (rule.value = e.currentTarget.value)}
				>
					{#each options as o (o.value)}
						<option value={o.value}>{o.label}</option>
					{/each}
				</select>
			{:else if meta.type === 'number' || rule.operator === 'within_days'}
				<div class="flex items-center gap-1.5">
					<Input
						type="number"
						min="0"
						class="w-20 tabular-nums"
						aria-label="Value"
						value={Number(rule.value ?? 0)}
						oninput={(e) => (rule.value = Number((e.currentTarget as HTMLInputElement).value))}
					/>
					<span class="text-xs text-muted-foreground">{rule.operator === 'within_days' ? 'days' : meta.unit}</span>
				</div>
			{:else if meta.type === 'date'}
				<Input
					type="date"
					class="w-40"
					aria-label="Value"
					value={String(rule.value ?? '')}
					oninput={(e) => (rule.value = (e.currentTarget as HTMLInputElement).value)}
				/>
			{:else}
				<Input
					class="w-48"
					placeholder="Type a value…"
					aria-label="Value"
					value={String(rule.value ?? '')}
					oninput={(e) => (rule.value = (e.currentTarget as HTMLInputElement).value)}
				/>
			{/if}
		</div>
	{/if}

	<span class="ml-auto pl-1 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums" title="People this condition matches on its own">
		{matches} match
	</span>
	<button
		type="button"
		class="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
		aria-label="Remove condition"
		onclick={onremove}
	>
		<X class="size-3.5" />
	</button>
</div>
