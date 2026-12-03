import { noAuthorization } from '../editorUtils.js'

export function wxCreateCoverThumbnail(url) {
  noAuthorization('wxCreateCoverThumbnail')
  return url
}

export default {
  wxCreateCoverThumbnail
}