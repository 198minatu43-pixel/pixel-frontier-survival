import React, { useMemo } from 'react';
import { BLOCKS, ITEMS3D, getBlockAtlas } from '../game/voxel/blocks';
import { ItemKey } from '../game/voxel/types3d';

interface ItemSwatch3DProps {
  itemId: ItemKey;
  size?: number;
}

export const ItemSwatch3D: React.FC<ItemSwatch3DProps> = ({ itemId, size = 28 }) => {
  const def = ITEMS3D[itemId];
  const blockUrl = useMemo(() => {
    const tile =
      def?.uvTile !== undefined
        ? def.uvTile
        : def?.placeBlock !== undefined
          ? BLOCKS[def.placeBlock]?.uvTop
          : undefined;
    if (tile !== undefined) {
      return getBlockAtlas().dataUrls[tile] || null;
    }
    return null;
  }, [def]);

  if (blockUrl) {
    return (
      <img
        src={blockUrl}
        alt={def.name}
        width={size}
        height={size}
        className="pixelated pointer-events-none select-none border border-black/40"
        style={{ width: size, height: size }}
      />
    );
  }

  const color = def?.color || '#cbd5e1';

  // Tool / Weapon / Rail / Food simple crisp pixel SVG icon
  if (def?.toolKind === 'pickaxe') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="7" y="4" width="2" height="10" fill="#78350f" />
        <rect x="2" y="2" width="12" height="3" fill={color} />
        <rect x="2" y="5" width="2" height="2" fill={color} />
        <rect x="12" y="5" width="2" height="2" fill={color} />
      </svg>
    );
  }

  if (def?.toolKind === 'sword') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="7" y="1" width="2" height="9" fill={color} />
        <rect x="4" y="10" width="8" height="2" fill="#f59e0b" />
        <rect x="7" y="12" width="2" height="3" fill="#78350f" />
      </svg>
    );
  }

  if (def?.toolKind === 'bow') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="9" y="2" width="2" height="2" fill="#9a683a" />
        <rect x="11" y="4" width="2" height="8" fill="#9a683a" />
        <rect x="9" y="12" width="2" height="2" fill="#9a683a" />
        <rect x="7" y="2" width="1" height="12" fill="#e2e8f0" />
        <rect x="3" y="7" width="8" height="2" fill="#cbd5e1" />
        <rect x="2" y="6" width="2" height="4" fill="#38bdf8" />
      </svg>
    );
  }

  if (itemId === 'arrow') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="10" y="2" width="4" height="4" fill="#cbd5e1" />
        <rect x="7" y="5" width="4" height="2" fill="#9a683a" />
        <rect x="5" y="7" width="4" height="2" fill="#9a683a" />
        <rect x="2" y="10" width="4" height="4" fill="#f8fafc" />
      </svg>
    );
  }

  if (def?.toolKind === 'shovel') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="7" y="6" width="2" height="8" fill="#78350f" />
        <rect x="5" y="2" width="6" height="4" fill={color} />
        <rect x="6" y="1" width="4" height="1" fill={def.accent} />
      </svg>
    );
  }

  if (def?.toolKind === 'shield' || itemId === 'shield') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="3" y="2" width="10" height="10" fill="#94a3b8" />
        <rect x="4" y="3" width="8" height="9" fill="#8b5a2b" />
        <rect x="5" y="12" width="6" height="2" fill="#94a3b8" />
        <rect x="6" y="13" width="4" height="1" fill="#8b5a2b" />
        <rect x="7" y="6" width="2" height="3" fill="#e2e8f0" />
      </svg>
    );
  }

  if (def?.toolKind === 'axe' || def?.toolKind === 'hoe') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="7" y="3" width="2" height="11" fill="#78350f" />
        <rect x="3" y="2" width="6" height="4" fill={color} />
        {def?.toolKind === 'axe' && <rect x="3" y="6" width="3" height="2" fill={color} />}
      </svg>
    );
  }

  if (def?.toolKind === 'fishing_rod') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="2" y="12" width="2" height="2" fill="#78350f" />
        <rect x="4" y="10" width="2" height="2" fill="#9a683a" />
        <rect x="6" y="8" width="2" height="2" fill="#9a683a" />
        <rect x="8" y="6" width="2" height="2" fill="#9a683a" />
        <rect x="10" y="3" width="2" height="3" fill="#9a683a" />
        <rect x="12" y="4" width="1" height="7" fill="#e2e8f0" />
        <rect x="11" y="11" width="3" height="2" fill="#ef4444" />
      </svg>
    );
  }

  if (def?.toolKind === 'bucket' || itemId === 'milk_bucket' || itemId === 'empty_bucket' || itemId === 'lava_bucket') {
    const fillHex =
      itemId === 'milk_bucket'
        ? '#f8fafc'
        : itemId === 'lava_bucket'
          ? '#f97316'
          : itemId === 'empty_bucket'
            ? '#334155'
            : '#38bdf8';
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="5" y="2" width="6" height="2" fill="#64748b" />
        <rect x="3" y="4" width="10" height="2" fill={fillHex} />
        {itemId === 'lava_bucket' && <rect x="5" y="4" width="5" height="1" fill="#fde047" />}
        <rect x="3" y="6" width="10" height="7" fill="#94a3b8" />
        <rect x="4" y="7" width="8" height="4" fill="#cbd5e1" />
        <rect x="4" y="13" width="8" height="1" fill="#64748b" />
      </svg>
    );
  }

  if (itemId === 'shears') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="9" y="2" width="4" height="3" fill="#cbd5e1" />
        <rect x="7" y="4" width="3" height="3" fill="#e2e8f0" />
        <rect x="3" y="7" width="5" height="3" fill="#94a3b8" />
        <rect x="2" y="10" width="4" height="4" fill="#dc2626" />
        <rect x="8" y="10" width="4" height="4" fill="#dc2626" />
      </svg>
    );
  }

  if (itemId === 'wool') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="2" y="3" width="12" height="10" fill="#f8fafc" />
        <rect x="4" y="5" width="4" height="3" fill="#e2e8f0" />
        <rect x="9" y="8" width="4" height="3" fill="#cbd5e1" />
        <rect x="3" y="12" width="10" height="1" fill="#94a3b8" />
      </svg>
    );
  }

  if (itemId === 'gunpowder' || itemId === 'clay_ball') {
    const main = itemId === 'gunpowder' ? '#475569' : '#94a3b8';
    const hi = itemId === 'gunpowder' ? '#94a3b8' : '#cbd5e1';
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="5" y="4" width="6" height="8" fill={main} />
        <rect x="4" y="6" width="8" height="4" fill={main} />
        <rect x="6" y="5" width="3" height="2" fill={hi} />
      </svg>
    );
  }

  if (itemId === 'ender_pearl' || itemId === 'slimeball') {
    const outer = itemId === 'ender_pearl' ? '#0f766e' : '#22c55e';
    const inner = itemId === 'ender_pearl' ? '#2dd4bf' : '#86efac';
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="5" y="3" width="6" height="10" fill={outer} />
        <rect x="3" y="5" width="10" height="6" fill={outer} />
        <rect x="5" y="5" width="5" height="5" fill={inner} />
        <rect x="6" y="6" width="2" height="2" fill="#ffffff" />
      </svg>
    );
  }

  if (itemId === 'raw_beef' || itemId === 'cooked_beef') {
    const cooked = itemId === 'cooked_beef';
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="7" y="2" width="5" height="2" fill={cooked ? '#451a03' : '#7f1d1d'} />
        <rect x="5" y="4" width="8" height="4" fill={cooked ? '#78350f' : '#b91c1c'} />
        <rect x="3" y="7" width="9" height="4" fill={cooked ? '#92400e' : '#dc2626'} />
        <rect x="4" y="11" width="6" height="2" fill={cooked ? '#5c2d16' : '#991b1b'} />
        <rect x="7" y="6" width="3" height="2" fill={cooked ? '#b45309' : '#fca5a5'} />
        <rect x="5" y="9" width="2" height="2" fill={cooked ? '#d97706' : '#fecaca'} />
      </svg>
    );
  }

  if (itemId === 'raw_fish' || itemId === 'cooked_fish') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="4" y="5" width="8" height="6" fill={color} />
        <rect x="11" y="4" width="3" height="8" fill={def.accent} />
        <rect x="2" y="7" width="2" height="2" fill={color} />
        <rect x="5" y="6" width="2" height="2" fill="#0f172a" />
      </svg>
    );
  }

  if (
    itemId === 'glass_bottle' ||
    itemId === 'water_bottle' ||
    itemId === 'healing_potion' ||
    itemId === 'swiftness_potion' ||
    itemId === 'strength_potion' ||
    itemId === 'fire_resist_potion' ||
    itemId === 'regen_potion'
  ) {
    const liquid =
      itemId === 'glass_bottle'
        ? '#1e293b'
        : itemId === 'water_bottle'
          ? '#38bdf8'
          : color;
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="6" y="1" width="4" height="2" fill="#9a683a" />
        <rect x="6" y="3" width="4" height="3" fill="#bae6fd" />
        <rect x="4" y="6" width="8" height="7" fill="#bae6fd" />
        <rect x="5" y="7" width="6" height="5" fill={liquid} />
        <rect x="6" y="8" width="2" height="2" fill="#ffffff" fillOpacity="0.55" />
      </svg>
    );
  }

  if (
    itemId === 'bread' ||
    itemId === 'apple' ||
    itemId === 'carrot' ||
    itemId === 'moonberry' ||
    itemId === 'melon_slice' ||
    itemId === 'pumpkin_pie' ||
    itemId === 'beetroot' ||
    itemId === 'beetroot_soup' ||
    itemId === 'potato' ||
    itemId === 'baked_potato' ||
    itemId === 'cookie'
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        {itemId === 'apple' ? (
          <>
            <rect x="7" y="2" width="2" height="2" fill="#78350f" />
            <rect x="9" y="2" width="2" height="2" fill="#4ade80" />
            <rect x="4" y="4" width="8" height="9" fill="#ef4444" />
            <rect x="5" y="5" width="2" height="3" fill="#fca5a5" />
          </>
        ) : itemId === 'carrot' ? (
          <>
            <rect x="6" y="2" width="4" height="3" fill="#22c55e" />
            <rect x="5" y="5" width="6" height="4" fill="#f97316" />
            <rect x="6" y="9" width="4" height="3" fill="#ea580c" />
            <rect x="7" y="12" width="2" height="2" fill="#c2410c" />
          </>
        ) : itemId === 'bread' ? (
          <>
            <rect x="2" y="6" width="12" height="6" fill="#d97706" />
            <rect x="3" y="4" width="10" height="3" fill="#f59e0b" />
            <rect x="5" y="5" width="2" height="2" fill="#fde68a" />
            <rect x="9" y="5" width="2" height="2" fill="#fde68a" />
          </>
        ) : itemId === 'melon_slice' ? (
          <>
            <rect x="3" y="9" width="10" height="3" fill="#16a34a" />
            <rect x="4" y="5" width="8" height="4" fill="#ef4444" />
            <rect x="6" y="6" width="1" height="1" fill="#0f172a" />
            <rect x="9" y="7" width="1" height="1" fill="#0f172a" />
          </>
        ) : itemId === 'pumpkin_pie' ? (
          <>
            <rect x="2" y="6" width="12" height="6" fill="#d97706" />
            <rect x="3" y="5" width="10" height="4" fill="#ea580c" />
            <rect x="6" y="6" width="4" height="2" fill="#fef3c7" />
          </>
        ) : itemId === 'beetroot_soup' ? (
          <>
            <rect x="2" y="6" width="12" height="6" fill="#9a683a" />
            <rect x="3" y="5" width="10" height="3" fill="#b91c1c" />
            <rect x="6" y="6" width="3" height="1" fill="#fca5a5" />
          </>
        ) : itemId === 'cookie' ? (
          <>
            <rect x="4" y="4" width="8" height="8" fill="#b47d49" />
            <rect x="5" y="6" width="2" height="2" fill="#451a03" />
            <rect x="9" y="5" width="2" height="2" fill="#451a03" />
            <rect x="8" y="9" width="2" height="2" fill="#451a03" />
          </>
        ) : (
          <>
            <rect x="5" y="3" width="6" height="3" fill={def.accent} />
            <rect x="4" y="6" width="8" height="6" fill={color} />
          </>
        )}
      </svg>
    );
  }

  if (itemId === 'paper' || itemId === 'sugar') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="3" y="3" width="10" height="10" fill={color} />
        <rect x="5" y="5" width="6" height="2" fill={def.accent} />
        <rect x="5" y="8" width="5" height="2" fill={def.accent} />
      </svg>
    );
  }

  if (
    itemId === 'iron_ingot' ||
    itemId === 'gold_ingot' ||
    itemId === 'copper_ingot' ||
    itemId === 'tin_ingot' ||
    itemId === 'bronze_ingot'
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="3" y="5" width="10" height="6" fill={color} />
        <rect x="4" y="4" width="8" height="2" fill={def.accent} />
        <rect x="2" y="8" width="12" height="3" fill={color} />
        <rect x="3" y="11" width="10" height="1" fill="#0f172a" fillOpacity="0.35" />
      </svg>
    );
  }

  if (
    itemId === 'diamond' ||
    itemId === 'emerald' ||
    itemId === 'lapis' ||
    itemId === 'redstone' ||
    itemId === 'crystal_shard'
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="6" y="2" width="4" height="2" fill={def.accent} />
        <rect x="4" y="4" width="8" height="7" fill={color} />
        <rect x="6" y="11" width="4" height="3" fill={color} />
        <rect x="5" y="5" width="3" height="3" fill="#ffffff" fillOpacity="0.45" />
      </svg>
    );
  }

  if (itemId === 'minecart') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="2" y="5" width="12" height="6" fill="#64748b" />
        <rect x="3" y="6" width="10" height="2" fill="#334155" />
        <rect x="3" y="11" width="3" height="3" fill="#1e293b" />
        <rect x="10" y="11" width="3" height="3" fill="#1e293b" />
      </svg>
    );
  }

  if (def?.armorDefense) {
    if (def.armorSlot === 'helmet') {
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
          <rect x="3" y="3" width="10" height="8" fill={color} />
          <rect x="3" y="8" width="3" height="4" fill={color} />
          <rect x="10" y="8" width="3" height="4" fill={color} />
          <rect x="6" y="8" width="4" height="4" fill="#0f172a" fillOpacity="0.6" />
        </svg>
      );
    }
    if (def.armorSlot === 'legs') {
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
          <rect x="3" y="2" width="10" height="4" fill={color} />
          <rect x="3" y="6" width="4" height="8" fill={color} />
          <rect x="9" y="6" width="4" height="8" fill={color} />
        </svg>
      );
    }
    if (def.armorSlot === 'boots') {
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
          <rect x="3" y="4" width="4" height="8" fill={color} />
          <rect x="2" y="10" width="5" height="3" fill={def.accent} />
          <rect x="9" y="4" width="4" height="8" fill={color} />
          <rect x="9" y="10" width="5" height="3" fill={def.accent} />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
        <rect x="2" y="3" width="12" height="4" fill={color} />
        <rect x="4" y="7" width="8" height="7" fill={color} />
        <rect x="6" y="3" width="4" height="2" fill="#0f172a" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated pointer-events-none">
      <rect x="3" y="3" width="10" height="10" rx="2" fill={color} />
      <rect x="5" y="5" width="4" height="3" fill="#ffffff" fillOpacity="0.35" />
    </svg>
  );
};
