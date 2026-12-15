<script module lang="ts">
	export const PROFILE_ICON_KEYS = [
		'user',
		'coffee',
		'cup-soda',
		'milk',
		'flame',
		'snowflake',
		'sun',
		'moon',
		'star',
		'heart',
		'sparkles',
		'crown',
		'smile',
		'leaf',
		'zap',
		'cat',
		'dog',
		'music',
		'gamepad-2',
		'palette'
	] as const;

	export type ProfileIconKey = (typeof PROFILE_ICON_KEYS)[number];
</script>

<script lang="ts">
	import {
		Cat,
		Coffee,
		Crown,
		CupSoda,
		Dog,
		Flame,
		Gamepad2,
		Heart,
		Leaf,
		Milk,
		Moon,
		Music,
		Palette,
		Smile,
		Snowflake,
		Sparkles,
		Star,
		Sun,
		User,
		Zap
	} from 'lucide-svelte';

	interface Props {
		icon?: string;
		class?: string;
	}

	let { icon = 'user', class: className = 'h-4 w-4' }: Props = $props();

	const normalized = $derived.by<ProfileIconKey>(() => {
		if ((PROFILE_ICON_KEYS as readonly string[]).includes(icon)) {
			return icon as ProfileIconKey;
		}
		switch (icon) {
			case '☕':
				return 'coffee';
			case '🧊':
				return 'snowflake';
			case '🥛':
				return 'milk';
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
{:else if normalized === 'cup-soda'}
	<CupSoda class={className} />
{:else if normalized === 'milk'}
	<Milk class={className} />
{:else if normalized === 'flame'}
	<Flame class={className} />
{:else if normalized === 'snowflake'}
	<Snowflake class={className} />
{:else if normalized === 'sun'}
	<Sun class={className} />
{:else if normalized === 'moon'}
	<Moon class={className} />
{:else if normalized === 'star'}
	<Star class={className} />
{:else if normalized === 'heart'}
	<Heart class={className} />
{:else if normalized === 'sparkles'}
	<Sparkles class={className} />
{:else if normalized === 'crown'}
	<Crown class={className} />
{:else if normalized === 'smile'}
	<Smile class={className} />
{:else if normalized === 'leaf'}
	<Leaf class={className} />
{:else if normalized === 'zap'}
	<Zap class={className} />
{:else if normalized === 'cat'}
	<Cat class={className} />
{:else if normalized === 'dog'}
	<Dog class={className} />
{:else if normalized === 'music'}
	<Music class={className} />
{:else if normalized === 'gamepad-2'}
	<Gamepad2 class={className} />
{:else if normalized === 'palette'}
	<Palette class={className} />
{:else}
	<User class={className} />
{/if}
