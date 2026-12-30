// 同名点歌人在节日场景和歌单里用同一头像，与歌曲顺序无关。
export function createAvatarPicker(avatars: string[]) {
  return (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (Math.imul(hash, 31) + name.charCodeAt(i)) | 0;
    }
    return avatars[(hash >>> 0) % avatars.length];
  };
}
