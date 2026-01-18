
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import htm from 'htm';
import * as icons from 'lucide-react';
import { generateRSAKeys, toHex4, encrypt, decrypt } from './crypto.js';

const html = htm.bind(React.createElement);

// Lucideアイコンを簡単に使うためのコンポーネント
const Icon = ({ name, size = 20, className = "" }) => {
  const LucideIcon = icons[name];
  return React.createElement(LucideIcon, { size, className });
};

const App = () => {
  const [myKeys, setMyKeys] = useState(null);
  const [inputPublicKey, setInputPublicKey] = useState('');
  const [inputPrivateKey, setInputPrivateKey] = useState('');
  const [plainText, setPlainText] = useState('');
  const [decryptedResult, setDecryptedResult] = useState(null);
  const [activeTab, setActiveTab] = useState('generate');
  const [showMathDetails, setShowMathDetails] = useState(false);

  const handleGenerateKeys = () => {
    const { n, d, p, q, phi, e } = generateRSAKeys();
    const nHex = toHex4(n);
    const dHex = toHex4(d);
    
    setMyKeys({
      publicKey: nHex,
      privateKey: dHex,
      n,
      p,
      q,
      phi,
      e,
      d
    });
    
    setInputPrivateKey(dHex);
    setShowMathDetails(false); // 生成時は詳細を閉じておく
  };

  const handleDownload = () => {
    if (!inputPublicKey || !plainText) {
      alert("「相手の公開コード」と「文章」を入力してください。");
      return;
    }
    try {
      const cipher = encrypt(plainText, inputPublicKey);
      const data = {
        payload: cipher,
        publicKeyUsed: inputPublicKey,
        version: "4.3-hex-js"
      };

      const jsonString = JSON.stringify(data, null, 2);
      const randomId = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
      const fileName = `公開鍵${inputPublicKey}_from_${randomId}.crypt`;

      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("暗号化に失敗しました。16進数4桁(0-9, A-F)を確認してください。");
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!inputPrivateKey) {
      alert("復号に使用する「自分の秘密コード」を入力してください。");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target.result;
        const data = JSON.parse(content);
        const result = decrypt(data.payload, data.publicKeyUsed, inputPrivateKey);
        setDecryptedResult(result);
      } catch (err) {
        alert("復号に失敗しました。秘密コードが正しいか、ファイルが壊れていないか確認してください。");
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return html`
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <header className="bg-slate-900 text-white shadow-lg p-6 mb-8">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <${Icon} name="ShieldCheck" size=${32} className="text-emerald-400" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">情報Ⅰ 暗号化学習ツール</h1>
              <p className="text-slate-400 text-sm opacity-80">RSA公開鍵暗号 (16進数4桁版)</p>
            </div>
          </div>
          <div className="hidden md:block text-right text-[10px] font-mono opacity-50 uppercase tracking-widest">
            Module: Cyber Security<br />
            Mode: Secure Standard Download
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4">
        <nav className="flex bg-white rounded-2xl shadow-sm mb-8 border border-slate-200 p-1">
          <button 
            onClick=${() => setActiveTab('generate')}
            className=${`flex-1 py-3 flex items-center justify-center gap-2 rounded-xl transition-all font-bold text-sm ${activeTab === 'generate' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}
          >
            <${Icon} name="Key" size=${18} /> 1. 鍵の生成
          </button>
          <button 
            onClick=${() => setActiveTab('encrypt')}
            className=${`flex-1 py-3 flex items-center justify-center gap-2 rounded-xl transition-all font-bold text-sm ${activeTab === 'encrypt' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}
          >
            <${Icon} name="Send" size=${18} /> 2. 暗号化
          </button>
          <button 
            onClick=${() => setActiveTab('decrypt')}
            className=${`flex-1 py-3 flex items-center justify-center gap-2 rounded-xl transition-all font-bold text-sm ${activeTab === 'decrypt' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}
          >
            <${Icon} name="Unlock" size=${18} /> 3. 復号
          </button>
        </nav>

        <div className="space-y-6">
          ${activeTab === 'generate' && html`
            <section className="bg-white p-8 rounded-2xl shadow-md border border-slate-100">
              <div className="flex items-center gap-2 mb-6 text-slate-900 font-bold border-b border-slate-100 pb-4">
                <${Icon} name="Hash" size=${20} className="text-indigo-500" />
                <h2 className="text-xl">ペアとなる鍵を作る</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
                <div className="md:col-span-2">
                  <p className="text-slate-600 text-sm leading-relaxed mb-6">
                    3桁の素数（101〜251）を2つ選び、その積から4桁の16進数コード（公開鍵と秘密鍵）を生成します。
                  </p>
                  <button 
                    onClick=${handleGenerateKeys}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg shadow-indigo-100"
                  >
                    <${Icon} name="RefreshCw" size=${22} className=${myKeys ? "" : "animate-spin"} />
                    新しい鍵を発行する
                  </button>
                </div>
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                  <div className="text-[10px] text-slate-500 font-black uppercase mb-3 tracking-widest flex items-center gap-1">
                    <${Icon} name="Binary" size=${12} /> Primes Used
                  </div>
                  ${myKeys ? html`
                    <div className="space-y-2">
                      <div className="flex justify-between items-center bg-white p-2 px-3 rounded-lg border border-slate-200 shadow-sm font-mono text-sm">
                        <span className="text-slate-400">P:</span>
                        <span className="font-bold text-indigo-600">${myKeys.p}</span>
                      </div>
                      <div className="flex justify-between items-center bg-white p-2 px-3 rounded-lg border border-slate-200 shadow-sm font-mono text-sm">
                        <span className="text-slate-400">Q:</span>
                        <span className="font-bold text-indigo-600">${myKeys.q}</span>
                      </div>
                    </div>
                  ` : html`<div className="h-16 flex items-center justify-center text-slate-300 italic text-xs">未生成</div>`}
                </div>
              </div>

              ${myKeys && html`
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="p-6 bg-slate-50 border-2 border-indigo-50 rounded-2xl">
                    <div className="text-[10px] font-black text-indigo-500 mb-1 uppercase tracking-widest">Public Key (16進数4桁)</div>
                    <div className="text-5xl font-mono text-slate-900 font-bold">${myKeys.publicKey}</div>
                    <p className="text-[11px] text-slate-400 mt-3 font-medium">※暗号化のために相手に教えるコード</p>
                  </div>
                  <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-xl border-2 border-slate-800">
                    <div className="text-[10px] font-black text-rose-400 mb-1 uppercase tracking-widest">Private Key (16進数4桁)</div>
                    <div className="text-5xl font-mono text-white font-bold">${myKeys.privateKey}</div>
                    <p className="text-[11px] text-slate-500 mt-3 font-medium">※あなただけが持つ、秘密のコード</p>
                  </div>
                </div>

                <!-- 計算過程セクション -->
                <div className="mt-12 pt-8 border-t border-slate-100">
                   <button 
                     onClick=${() => setShowMathDetails(!showMathDetails)}
                     className="flex items-center gap-2 text-slate-400 hover:text-slate-600 transition-colors text-sm font-bold mx-auto"
                   >
                     <${Icon} name=${showMathDetails ? "ChevronUp" : "ChevronDown"} size=${16} />
                     詳しく知りたい人向け：計算のしくみ
                   </button>
                   
                   ${showMathDetails && html`
                     <div className="mt-6 p-6 bg-slate-50 rounded-2xl border border-slate-200 animate-in fade-in slide-in-from-top-2 duration-300">
                       <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                         <${Icon} name="Calculator" size=${14} />RSA鍵生成のステップ
                       </h3>
                       
                       <div className="space-y-4 font-mono text-xs md:text-sm">
                         <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                           <div className="text-indigo-600 font-bold mb-1">Step 1: 公開コード(n)の計算</div>
                           <p className="text-slate-600">2つの素数 p と q を掛けます</p>
                           <div className="mt-2 text-lg">
                             ${myKeys.p} × ${myKeys.q} = <span className="text-slate-900 font-bold">${myKeys.n}</span>
                           </div>
                           <div className="text-[10px] text-slate-400 mt-1">
                             16進数に変換: <span className="font-bold">${myKeys.publicKey}</span>
                           </div>
                         </div>

                         <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                           <div className="text-indigo-600 font-bold mb-1">Step 2: φ(n) の計算</div>
                           <p className="text-slate-600">L = (p - 1) × (q - 1) を求めます</p>
                           <div className="mt-2 text-lg">
                             (${myKeys.p}-1) × (${myKeys.q}-1) = <span className="text-slate-900 font-bold">${myKeys.phi}</span>
                           </div>
                         </div>

                         <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                           <div className="text-indigo-600 font-bold mb-1">Step 3: 秘密コード(d)の計算</div>
                           <p className="text-slate-600">d × e ≡ 1 (mod L) となる d を探します</p>
                           <div className="mt-2 space-y-1">
                             <div>公開指数 e = <span className="font-bold">${myKeys.e}</span></div>
                             <div className="text-lg">
                               d = <span className="text-rose-600 font-bold">${myKeys.d}</span>
                             </div>
                             <div className="text-[10px] text-slate-400">
                               (${myKeys.d} × ${myKeys.e}) ÷ ${myKeys.phi} の余りは 1 になります
                             </div>
                             <div className="text-[10px] text-slate-400">
                               16進数に変換: <span className="font-bold">${myKeys.privateKey}</span>
                             </div>
                           </div>
                         </div>
                       </div>

                       <!-- 補足コラム -->
                       <div className="mt-8 p-6 bg-indigo-50 rounded-2xl border border-indigo-100 shadow-sm">
                         <h4 className="text-sm font-bold text-indigo-900 mb-3 flex items-center gap-2">
                           <${Icon} name="Lightbulb" size=${18} className="text-indigo-600" />
                           コラム：なぜ秘密を守れるの？
                         </h4>
                         <div className="text-xs text-indigo-800 leading-relaxed space-y-3">
                           <p>
                             公開コード(<span className="font-mono font-bold italic">n</span>)は、2つの大きな素数 <span className="font-mono font-bold italic">p</span> と <span className="font-mono font-bold italic">q</span> を掛け算して作られています。
                           </p>
                           <p>
                             実は、秘密コード(<span className="font-mono font-bold italic">d</span>)を導き出すには、元の <span className="font-mono font-bold italic">p</span> と <span className="font-mono font-bold italic">q</span> が何だったのかを知る必要があります。
                           </p>
                           <p className="bg-white/50 p-3 rounded-lg border border-indigo-200/50">
                             <strong>素因数分解の困難さ：</strong><br />
                             「掛け算」は一瞬ですが、その逆の「素因数分解（掛け合わせる前の素数を見つけること）」は、数字が巨大になると最新のコンピュータを使っても何万年もかかるほど難しい計算になります。
                           </p>
                           <p>
                             この「一方通行の計算のしやすさ」を利用しているため、たとえ公開コードが誰に見られても、そこから秘密コードを割り出すことは実質的に不可能なのです。これが現代のインターネット通信を守るRSA暗号の安全性の正体です。
                           </p>
                         </div>
                       </div>
                       
                       <p className="mt-6 text-[10px] text-slate-400 leading-relaxed italic text-center">
                         ※ツールを使うだけなら、これらの計算を覚える必要はありません。コンピュータが裏側でこれらを一瞬で行っています。
                       </p>
                     </div>
                   `}
                </div>
              `}
            </section>
          `}

          ${activeTab === 'encrypt' && html`
            <section className="bg-white p-8 rounded-2xl shadow-md border border-slate-100">
              <div className="flex items-center gap-2 mb-6 text-slate-900 font-bold border-b border-slate-100 pb-4">
                <${Icon} name="Lock" size=${20} className="text-indigo-500" />
                <h2 className="text-xl">メッセージを暗号化</h2>
              </div>
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">相手の公開コード (16進数4桁)</label>
                  <input 
                    type="text" 
                    maxLength="4"
                    value=${inputPublicKey}
                    onChange=${(e) => setInputPublicKey(e.target.value.toUpperCase())}
                    placeholder="E.g. A1F4"
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-4xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-inner"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-widest">本文</label>
                  <textarea 
                    rows="3"
                    value=${plainText}
                    onChange=${(e) => setPlainText(e.target.value)}
                    placeholder="秘密のメッセージを入力..."
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                  />
                </div>
                <button 
                  onClick=${handleDownload}
                  disabled=${!inputPublicKey || !plainText}
                  className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-300 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 shadow-lg transition-all active:scale-95"
                >
                  <${Icon} name="Download" size=${22} /> 暗号化ファイルを保存
                </button>
              </div>
            </section>
          `}

          ${activeTab === 'decrypt' && html`
            <section className="bg-white p-8 rounded-2xl shadow-md border border-slate-100">
              <div className="flex items-center gap-2 mb-6 text-slate-900 font-bold border-b border-slate-100 pb-4">
                <${Icon} name="Unlock" size=${20} className="text-indigo-500" />
                <h2 className="text-xl">暗号を解読</h2>
              </div>
              <div className="space-y-8">
                <div className="bg-slate-900 p-6 rounded-2xl">
                  <label className="block text-xs font-black text-indigo-400 mb-3 uppercase tracking-widest">自分の秘密コード (16進数4桁)</label>
                  <input 
                    type="text" 
                    maxLength="4"
                    value=${inputPrivateKey}
                    onChange=${(e) => setInputPrivateKey(e.target.value.toUpperCase())}
                    placeholder="0000"
                    className="w-full p-4 bg-slate-800 border border-slate-700 text-white rounded-xl font-mono text-4xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="relative group">
                  <div className=${`p-10 border-4 border-dashed rounded-2xl text-center transition-all ${inputPrivateKey ? 'border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-white cursor-pointer' : 'border-slate-100 bg-slate-50 opacity-40 cursor-not-allowed'}`}>
                    <input 
                      type="file" 
                      accept=".crypt"
                      disabled=${!inputPrivateKey}
                      onChange=${handleFileUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <${Icon} name="Upload" size=${48} className=${`mx-auto mb-4 ${inputPrivateKey ? 'text-indigo-500' : 'text-slate-300'}`} />
                    <p className="font-bold text-slate-700">暗号化ファイル (.crypt) を選択</p>
                  </div>
                </div>
                ${decryptedResult !== null && html`
                  <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 animate-in fade-in zoom-in-95 duration-300 shadow-inner">
                    <div className="flex items-center justify-between mb-4 text-emerald-800 font-bold text-sm uppercase">
                      <span>解読結果:</span>
                      <button onClick=${() => setDecryptedResult(null)}><${Icon} name="RefreshCw" size=${16} /></button>
                    </div>
                    <div className="p-5 bg-white border border-emerald-200 rounded-xl text-slate-900 font-medium whitespace-pre-wrap leading-relaxed shadow-sm">
                      ${decryptedResult}
                    </div>
                  </div>
                `}
              </div>
            </section>
          `}
        </div>
      </main>

      <footer className="max-w-4xl mx-auto px-4 mt-12 flex flex-col md:flex-row gap-6 items-center border-t border-slate-200 pt-8 opacity-60">
        <${Icon} name="Info" size=${24} className="text-slate-400" />
        <p className="text-[11px] leading-relaxed">
          <strong>RSA暗号学習ポイント:</strong> 公開鍵（誰でも見れる）で暗号化し、対になる秘密鍵（自分だけが持つ）で復号する仕組みです。 16進数4桁（n=0000〜FFFF）という短い鍵を使用することで、情報の授業での交換や黒板掲示を容易にしています。
        </p>
      </footer>
    </div>
  `;
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(React.createElement(App));
}
