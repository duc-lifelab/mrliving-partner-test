/* ============================================================================
   居家先生｜新莊旗艦店「門市伙伴測試用」連線設定（前端公開設定檔）
   - 使用 Supabase Publishable Key（前端公開安全金鑰，搭配 RLS 嚴格隔離每位夥伴資料）
   ============================================================================ */
window.APP_CONFIG = {
  storeName: '新莊旗艦店',
  appTitle: '門市接待小工具（測試版）',
  supabaseUrl: 'https://bjcxhxijbntbrnztcfav.supabase.co',
  supabaseAnonKey: 'sb_publishable_mCiJndLSe93CdYXdNyLG3A_z4Wt-cWc',
  privateDataBucket: 'app-assets',
  privateDataPath: 'data.json',
  allowLocalDataFallback: false
};
