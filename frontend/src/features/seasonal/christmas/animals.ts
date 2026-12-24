import cat from "./art/cat.svg";
import rabbit from "./art/rabbit.svg";
import penguin from "./art/penguin.svg";
import bear from "./art/bear.svg";

const animals = [cat, rabbit, penguin, bear];

// 同名点歌人在车窗和歌单里用同一只动物，与歌曲顺序无关。
export function avatar(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (Math.imul(hash, 31) + name.charCodeAt(i)) | 0;
  }
  return animals[(hash >>> 0) % animals.length];
}
