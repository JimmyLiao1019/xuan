
export interface QuoteItem {
  id: string;
  code: string;
  name: string;
  spec: string;
  unitPrice: number;
  quantity: number;
  note: string;
}

export interface InternalCostItem {
  id: string;
  name: string;        // 拍攝人員名稱
  job: string;         // 工作內容
  amount: number;      // 發案金額
  paymentMethod: string; // 付款方式
  isPaid: boolean;     // 是否已付款
}

export interface Customer {
  id: string;
  name: string;
  address: string;
  taxId: string;
  phone: string;
  email: string;
  contactPerson: string;
}

export interface ServiceProduct {
  id: string;
  code: string;
  name: string;
  unitPrice: number;
  note: string;
}

export interface Staff {
  id: string;
  name: string;
  phone: string;
  title: string;
}

export interface QuoteData {
  activityName: string;
  companyName: string;
  companyAddress: string;
  taxId: string;
  phone: string;
  fax: string;
  email: string;
  quoteId: string;
  quoteDate: string;
  contactPerson: string;
  contactPhone: string;
  expiryDate: string;
  executionDate: string;
  executionLocation: string;
  items: QuoteItem[];
  taxType: string;
  taxRate: number;
  bankName: string;
  bankAccount: string;
  accountName: string;
  serviceDescription: string;
  notes: string;
  depositPercent: number;
  staffName: string;
  internalCosts: InternalCostItem[]; // 新增：內部成本清單
}

export interface AppState {
  currentQuote: QuoteData;
  gasUrl: string;
  isSaving: boolean;
  customers: Customer[];
  services: ServiceProduct[];
  staffList: Staff[];
}
