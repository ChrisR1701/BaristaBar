<script lang="ts">
	import {
		Coffee,
		CupSoda,
		Flame,
		Heart,
		Snowflake,
		Sparkles,
		Star,
		User
	} from 'lucide-svelte';

	export type ProfileIconKey =
		| 'user'
		| 'coffee'
		| 'flame'
		| 'snowflake'
		| 'cup-soda'
		| 'star'
		| 'heart'
		| 'sparkles';

	interface Props {
		icon?: string;
		class?: string;
	}

	let { icon = 'user', class: className = 'h-4 w-4' }: Props = $props();

	const normalized = $derived.by<ProfileIconKey>(() => {
		switch (icon) {
			case 'user':
			case 'coffee':
			case 'flame':
			case 'snowflake':
			case 'cup-soda':
			case 'star':
			case 'heart':
			case 'sparkles':
				return icon;
			case '☕':
				return 'coffee';
			case '🧊':
				return 'snowflake';
			case '🌟':
				return 'star';
			case '🤎':
			case '🫶':
				return 'heart';
			default:
				return 'user';
		}
	});
</script>

{#if normalized === 'coffee'}
	<Coffee class={className} />
{:else if normalized === 'flame'}
	<Flame class={className} />
{:else if normalized === 'snowflake'}
	<Snowflake class={className} />
{:else if normalized === 'cup-soda'}
	<CupSoda class={className} />
{:else if normalized === 'star'}
	<Star class={className} />
{:else if normalized === 'heart'}
	<Heart class={className} />
{:else if normalized === 'sparkles'}
	<Sparkles class={className} />
{:else}
	<User class={className} />
{/if}
