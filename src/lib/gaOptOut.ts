/** この印があるブラウザは、Googleアナリティクスで数えない（自分で読んだぶんを外すため） */
const OPT_OUT_KEY = 'pvm-ga-off';

/**
 * URLに ?nocount を付けて開くと、そのブラウザは以後数えない。?nocount=0 で元に戻す。
 * GA の読み込みより先に ga-disable-<ID> を立てる必要があるので、HTMLに直接埋め込むスクリプトにする
 */
export const gaOptOutScript = (measurementId: string) =>
  `try{var p=new URLSearchParams(location.search).get('nocount');if(p==='0')localStorage.removeItem('${OPT_OUT_KEY}');else if(p!==null)localStorage.setItem('${OPT_OUT_KEY}','1');if(localStorage.getItem('${OPT_OUT_KEY}'))window[${JSON.stringify(`ga-disable-${measurementId}`)}]=true}catch(e){}`;
