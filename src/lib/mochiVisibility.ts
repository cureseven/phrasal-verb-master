// 跳ねる鏡餅を片付けた（go back）かどうか。端末（localStorage）に覚えておく
import { createStoredFlag } from '@/lib/storedFlag';

export const {
  read: readMochiHidden,
  store: storeMochiHidden,
  subscribe: subscribeMochiHidden,
} = createStoredFlag('mochiHidden', '鏡餅の表示');
