// 開発中だけ表示する、アンカー広告のダミー。
// スマホでの AdSense のアンカー広告はおおむね高さ50〜100px なので、大きめの100pxで重なりを確かめる
export function AdPreviewBar() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 bottom-0 z-50 flex h-[100px] items-center justify-center border-t border-dashed border-amber-500 bg-amber-100/95 text-sm font-medium text-amber-800"
    >
      広告の表示位置（ローカル確認用のダミー）
    </div>
  );
}
