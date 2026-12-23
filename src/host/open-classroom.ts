/** 프로젝터에 띄울 창을 연다. 이미 열려 있으면 그 창을 앞으로 가져온다. */
export function openClassroom(code: string) {
  const url = `${location.pathname}${location.search}#/host/${code}/screen`;
  window.open(url, `classlive-screen-${code}`, 'popup,width=1280,height=720')?.focus();
}
