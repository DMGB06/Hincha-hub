export type {
  AvatarAccessorySlot,
  AvatarCatalog,
  AvatarCatalogItem,
  AvatarKitColors,
  AvatarLayerId,
  AvatarLook,
  AvatarLookAccessory,
  AvatarLookKit,
  AvatarLookValidation,
  AvatarPoseId,
  AvatarSlotId,
  AvatarSlotsCatalog,
} from "./types";

export {
  cloneDefaultAvatarLook,
  DEFAULT_AVATAR_LOOK,
} from "./defaults";

export {
  mergeAvatarLook,
  parseAvatarLook,
  validateAvatarLookAgainstCatalog,
} from "./schema";

export {
  assertSlotsCatalogValid,
  AVATAR_VIEW_BOX,
  buildAvatarCatalog,
  CORE_AVATAR_LAYER_IDS,
  getItemById,
  listItemsForSlot,
  sortLayersByZ,
} from "./catalog";

export {
  itemUnlockStatus,
  summarizeAvatarLook,
  validateAvatarLookForPlayer,
  type ItemUnlockStatus,
  type UnlockContext,
} from "./unlocks";
