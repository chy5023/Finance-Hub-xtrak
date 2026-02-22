import { db } from "./db";
import { sql } from "drizzle-orm";

const USER_ID = "1387883";

const categories = [
  { id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", name: "Food & Dining", icon: "utensils", color: "#22c55e", is_default: true, parent_id: null },
  { id: "ade47ad6-be82-47e3-8e26-1de108f28893", name: "Household", icon: "home", color: "#3b82f6", is_default: true, parent_id: null },
  { id: "eb67f4ee-cf11-40b4-8401-35521b70665e", name: "Transportation", icon: "car", color: "#f59e0b", is_default: true, parent_id: null },
  { id: "e993d006-6f50-490e-9d2d-d36453d9fd4e", name: "Shopping", icon: "shopping-bag", color: "#8b5cf6", is_default: true, parent_id: null },
  { id: "2af12452-e472-4969-a838-5051738e6913", name: "Entertainment", icon: "film", color: "#ec4899", is_default: true, parent_id: null },
  { id: "856116f9-309c-4a53-b2bc-8f6d21d24854", name: "Health", icon: "heart", color: "#06b6d4", is_default: true, parent_id: null },
  { id: "59d399c8-1149-4591-87a3-a29aa05c6698", name: "Energy & Telecom", icon: "zap", color: "#ef4444", is_default: true, parent_id: null },
  { id: "614e3bf8-f716-40e6-8b65-8ff5ac13797f", name: "Test1", icon: "receipt", color: "#22c55e", is_default: false, parent_id: null },
  { id: "85e1f9e4-137a-4a5a-ac3a-0fff57f76b19", name: "Business", icon: "receipt", color: "#22c55e", is_default: false, parent_id: null },
  { id: "bd4ca211-34d6-40cb-a7f4-a0228c6f8093", name: "Books, journals, etc", icon: "receipt", color: "#22c55e", is_default: false, parent_id: null },
  { id: "80ee84e0-6116-4ccc-a94f-344fdb6d7c17", name: "Apartment", icon: "receipt", color: "#22c55e", is_default: false, parent_id: null },
  { id: "11af93bf-2bc0-4504-a43c-415e3fcc0196", name: "Fitness", icon: "receipt", color: "#22c55e", is_default: false, parent_id: null },
  { id: "ed9f0579-49ef-41c4-bd44-05ecfda8488a", name: "Office supplies", icon: "receipt", color: "#22c55e", is_default: false, parent_id: null },
  { id: "a7c8337a-69f8-47e5-8e05-ead847dcbe17", name: "Test-sub1", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "614e3bf8-f716-40e6-8b65-8ff5ac13797f" },
  { id: "80cd5df3-6f05-423a-a945-b1dc584321b4", name: "Dry cleaning", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "ade47ad6-be82-47e3-8e26-1de108f28893" },
  { id: "3af17d53-e377-4b92-a307-320dc91cac51", name: "Pharmacy", icon: "heart", color: "#06b6d4", is_default: false, parent_id: "856116f9-309c-4a53-b2bc-8f6d21d24854" },
  { id: "43b40587-56bd-43cb-a529-01db5019bc5e", name: "Dining", icon: "utensils", color: "#22c55e", is_default: false, parent_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539" },
  { id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", name: "Food and drink", icon: "utensils", color: "#22c55e", is_default: false, parent_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539" },
  { id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", name: "Vehicle", icon: "car", color: "#f59e0b", is_default: false, parent_id: "eb67f4ee-cf11-40b4-8401-35521b70665e" },
  { id: "8b971e94-31c7-433d-a080-dde98362c399", name: "Insurance", icon: "home", color: "#3b82f6", is_default: false, parent_id: "ade47ad6-be82-47e3-8e26-1de108f28893" },
  { id: "2eacf028-7970-4110-8298-d342728bce80", name: "Clothing, shoes, etc.", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "ade47ad6-be82-47e3-8e26-1de108f28893" },
  { id: "6a5e69e4-9097-417d-8289-75f67a216606", name: "Bike", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "11af93bf-2bc0-4504-a43c-415e3fcc0196" },
  { id: "6793c49a-7fa0-489b-9ebb-8c9861a92e2a", name: "Furniture and fittings", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "80ee84e0-6116-4ccc-a94f-344fdb6d7c17" },
  { id: "778def46-0e0d-4bcb-bcd2-bc0c31c974eb", name: "Fuel", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "eb67f4ee-cf11-40b4-8401-35521b70665e" },
  { id: "8aa8b675-d819-4139-b2be-0a8724aa85c5", name: "Moving", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "80ee84e0-6116-4ccc-a94f-344fdb6d7c17" },
  { id: "21fb5295-c72a-4835-bbbd-0989042c3b25", name: "Electronics", icon: "receipt", color: "#22c55e", is_default: false, parent_id: "ade47ad6-be82-47e3-8e26-1de108f28893" },
];

const stores = [
  { id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", name: "COOP", is_default: true },
  { id: "b477228c-a346-4416-89e9-bfcb48a34b4d", name: "Migros", is_default: true },
  { id: "ba75cd04-acb8-4e4e-b09c-2bb11b434e3a", name: "Lidl", is_default: true },
  { id: "bd7bf1d8-f941-4445-9e63-cec3a7b6b5f9", name: "Aldi", is_default: true },
  { id: "b6eadb9e-709a-4066-9ab5-64e2e346a190", name: "Denner", is_default: true },
  { id: "25b5aedb-5dc4-4cfb-9809-2eb3e8fdb5b2", name: "Spar", is_default: true },
  { id: "12c7dea1-a7bd-41d5-8a6d-7c9ec51a5624", name: "Volg", is_default: true },
  { id: "b991a67a-6b57-4414-95f2-2f0af8c9e315", name: "Pressing Gottaz", is_default: false },
  { id: "a46904de-73e6-4995-ab2e-0b154d560350", name: "Hostpoint", is_default: false },
  { id: "7eaae51e-30c3-43c5-9e01-d69ee31d9519", name: "Amavita", is_default: false },
  { id: "28bf133d-a840-4bc0-a987-70ac1532bda5", name: "Calingo", is_default: false },
  { id: "eeaa48de-5376-4264-8777-07c21ef0c9f5", name: "Restaurant", is_default: false },
  { id: "924041c0-a92e-420d-b4e6-4d1864e56eee", name: "Westlake", is_default: false },
  { id: "ecd110df-35bf-4cdf-ba1d-d610353bde1c", name: "Blackwells", is_default: false },
  { id: "02f1afe1-6a93-4757-aeda-10fc3203d3dc", name: "Mr. Mint or similar / Coordonerie", is_default: false },
  { id: "f064c0ae-5566-487b-ae50-968c369a0006", name: "Bouche-rit.ch", is_default: false },
  { id: "ad47d451-9521-4e8e-b56c-608497b81ac6", name: "Amorino", is_default: false },
  { id: "7bdfc2fd-4781-4831-8cd7-a0b033d6fca2", name: "Kiss the ground", is_default: false },
  { id: "a5cc20bb-b1eb-470c-9162-12a305ae2079", name: "Morges Gare", is_default: false },
  { id: "b95806de-01d7-46d0-90ef-9b9c4ca47035", name: "Manor", is_default: false },
  { id: "44a0a4d2-1165-4817-a4ed-8c4d2e20a02e", name: "Rippone parking", is_default: false },
  { id: "91728f12-66f0-4a7a-86bf-c689be03eb49", name: "Rent", is_default: false },
  { id: "8a9ff852-149c-4d66-9514-3a3d133f19ad", name: "Jumbo", is_default: false },
  { id: "9a0af0ff-9d27-435c-a3db-45431b2720c5", name: "COOP- Vitality", is_default: false },
  { id: "0428081f-55db-4e40-a579-d8b2d25413fe", name: "Rochat", is_default: false },
  { id: "8ee34a87-49a1-4cf9-aae7-74df0b8b3600", name: "Conforama", is_default: false },
  { id: "1df9d00b-a0e7-4d29-ab49-90ef41bfef57", name: "Globus", is_default: false },
  { id: "b78d5ff7-58e6-46aa-84b3-f99b28bcdca5", name: "Calingo", is_default: false },
  { id: "2f959de4-ea01-461a-99bd-de576e3c8902", name: "Schweizer Paraplegiker-Stiftung", is_default: false },
  { id: "e5cf369a-436b-4477-8af2-a1e4d76814f7", name: "Friderici", is_default: false },
  { id: "945949d2-bcda-4048-b29c-9b19b378c151", name: "Digitec Galaxus", is_default: false },
  { id: "2a8b9d80-e157-4104-babe-86345dd4d4f5", name: "Office World", is_default: false },
  { id: "ba701d38-367a-4dc1-b591-999c7c7e5039", name: "Velomania", is_default: false },
  { id: "ed96718a-269c-439a-98d8-2d73a5d874ef", name: "Flon parking", is_default: false },
];

const expenses = [
  { id: "aba3a2d1-c3bb-494d-8f79-b74fa2d45a3f", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "40.60", currency: "CHF", description: "COOP", date: "2026-02-07", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-14 19:28:33.217394" },
  { id: "53199e29-c25f-4530-8c45-ed76f0700f13", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "22.90", currency: "CHF", description: "Denner", date: "2026-02-07", store_id: "b6eadb9e-709a-4066-9ab5-64e2e346a190", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "cc758f72-d31a-47aa-835c-87bca0ab6292", category_id: "3af17d53-e377-4b92-a307-320dc91cac51", amount: "14.55", currency: "CHF", description: "Resyl plus drops", date: "2026-01-13", store_id: "9a0af0ff-9d27-435c-a3db-45431b2720c5", is_recurring: false, created_at: "2026-02-14 19:31:35.324179" },
  { id: "13b3957a-76a3-4383-9c37-e47e3d961a4e", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "22.90", currency: "CHF", description: "Denner", date: "2026-02-02", store_id: "b6eadb9e-709a-4066-9ab5-64e2e346a190", is_recurring: false, created_at: "2026-02-14 19:40:04.410262" },
  { id: "47a1a6fe-28d0-4fd3-b409-b1108171c612", category_id: "3af17d53-e377-4b92-a307-320dc91cac51", amount: "5.95", currency: "CHF", description: "Eucalyptus oil", date: "2026-02-12", store_id: null, is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "df14464c-7bc7-46c1-aec3-3a0eed863a61", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "8.15", currency: "CHF", description: "Bacon, butter", date: "2026-02-12", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "3820c99c-0bc3-44bf-a9f3-a21ea201751c", category_id: "85e1f9e4-137a-4a5a-ac3a-0fff57f76b19", amount: "108.00", currency: "CHF", description: "Sites \"Basic\"", date: "2026-02-12", store_id: "a46904de-73e6-4995-ab2e-0b154d560350", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "55b9baa7-b13f-4716-b7eb-46efdcd277d0", category_id: "85e1f9e4-137a-4a5a-ac3a-0fff57f76b19", amount: "51.00", currency: "CHF", description: "Xtrak.app domain name", date: "2026-02-12", notes: "Xtrak.app domain name", store_id: "a46904de-73e6-4995-ab2e-0b154d560350", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "558a5b7b-3087-4758-b814-593bb57f446d", category_id: "80cd5df3-6f05-423a-a945-b1dc584321b4", amount: "22.58", currency: "CHF", description: "Ironing", date: "2026-02-12", store_id: "b991a67a-6b57-4414-95f2-2f0af8c9e315", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "512d8bbb-58ec-4559-9746-4b95b367c15f", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "43.00", currency: "CHF", description: "Kung-Fu", date: "2026-02-12", notes: "Kung-Fu, ", store_id: "eeaa48de-5376-4264-8777-07c21ef0c9f5", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "567a3bca-8d07-4b09-87d2-ddc9b6d2b7d9", category_id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", amount: "2.00", currency: "CHF", description: "Parking", date: "2026-02-13", store_id: "924041c0-a92e-420d-b4e6-4d1864e56eee", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "cc5a4dc1-e352-478c-a0d1-7edda7c5097c", category_id: "80cd5df3-6f05-423a-a945-b1dc584321b4", amount: "22.50", currency: "CHF", description: "Ironing", date: "2026-02-12", store_id: "b991a67a-6b57-4414-95f2-2f0af8c9e315", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "d91dc81e-fdef-4d6e-b1d5-ad86c65ea2f3", category_id: "bd4ca211-34d6-40cb-a7f4-a0228c6f8093", amount: "15.22", currency: "CHF", description: "Tim Chester, Blackwells", date: "2026-02-13", store_id: "ecd110df-35bf-4cdf-ba1d-d610353bde1c", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "4df70b09-b0d5-4e2c-9bf2-cb3b40fd8295", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "6.95", currency: "CHF", description: "Lunch", date: "2026-02-14", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "d23cf05d-7876-4d80-ac7b-4be4536d8781", category_id: "2eacf028-7970-4110-8298-d342728bce80", amount: "9.00", currency: "CHF", description: "Shoe polish ", date: "2026-02-14", store_id: "02f1afe1-6a93-4757-aeda-10fc3203d3dc", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "61e54e2b-a32b-4407-aa26-4a27c2934355", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "15.50", currency: "CHF", description: "Groceries", date: "2026-02-14", store_id: "f064c0ae-5566-487b-ae50-968c369a0006", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "582ebb41-9a0a-4913-95d0-7375a7e59864", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "6.90", currency: "CHF", description: "Hot chocolate", date: "2026-02-14", store_id: "ad47d451-9521-4e8e-b56c-608497b81ac6", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "34ce4a2d-e308-41ce-865a-606685524317", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "9.70", currency: "CHF", description: "Milch, bacon", date: "2026-02-14", store_id: "7bdfc2fd-4781-4831-8cd7-a0b033d6fca2", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "cc211cab-775d-464f-a205-1ffddd4e8904", category_id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", amount: "1.00", currency: "CHF", description: "Parking", date: "2026-02-14", store_id: "a5cc20bb-b1eb-470c-9162-12a305ae2079", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "9f91ee67-fb62-4ac2-8ef0-aae417a2eeb5", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "30.90", currency: "CHF", description: "Chocolate powder, Tea", date: "2026-02-14", store_id: "b95806de-01d7-46d0-90ef-9b9c4ca47035", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "1de98ead-5fd1-4f70-b9ac-01f0009f2751", category_id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", amount: "4.00", currency: "CHF", description: "Parking, Rippon", date: "2026-02-14", store_id: "44a0a4d2-1165-4817-a4ed-8c4d2e20a02e", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "f0378325-083d-4764-bda5-ea2bd1825382", category_id: "80cd5df3-6f05-423a-a945-b1dc584321b4", amount: "4.50", currency: "CHF", description: "Pressing Gottaz", date: "2026-02-10", store_id: "b991a67a-6b57-4414-95f2-2f0af8c9e315", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "aba6c6c4-b06e-4e73-a140-48ec35bc2a21", category_id: "80ee84e0-6116-4ccc-a94f-344fdb6d7c17", amount: "2200.00", currency: "CHF", description: "Rent", date: "2026-02-14", store_id: "91728f12-66f0-4a7a-86bf-c689be03eb49", is_recurring: true, recurrence_pattern: "monthly", recurrence_day: 27, created_at: "2026-02-14 16:30:00" },
  { id: "8fa31c39-4445-474f-8a12-2788f0d09b0d", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "22.90", currency: "CHF", description: "Denner", date: "2026-02-07", store_id: "b6eadb9e-709a-4066-9ab5-64e2e346a190", is_recurring: false, created_at: "2026-02-14 16:13:32.093061" },
  { id: "abab810b-33ec-4a33-90a4-65436fbafe36", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "16.25", currency: "CHF", description: "Leman Centre", date: "2026-02-11", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-14 19:19:25.009413" },
  { id: "6e3caf6d-89f1-4eeb-b1ba-1b16ea22e279", category_id: null, amount: "23.65", currency: "CHF", description: "Spanners", date: "2026-02-07", store_id: "8a9ff852-149c-4d66-9514-3a3d133f19ad", is_recurring: false, created_at: "2026-02-14 19:24:35.230359" },
  { id: "0e280d78-0dce-49ca-b7fe-62af281b89b1", category_id: null, amount: "14.95", currency: "CHF", description: "Wine", date: "2026-01-27", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-14 19:25:46.832522" },
  { id: "9e86fc32-3cae-43ae-8e94-da28e1beb6ca", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "37.90", currency: "CHF", description: "Powrfood AG: Creatine", date: "2026-02-11", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-15 17:25:24.280246" },
  { id: "0e37fe67-c001-4346-8cf8-936118a0f689", category_id: "6a5e69e4-9097-417d-8289-75f67a216606", amount: "30.00", currency: "CHF", description: "Rochat: Assioma plug", date: "2026-02-10", store_id: "0428081f-55db-4e40-a579-d8b2d25413fe", is_recurring: false, created_at: "2026-02-15 17:28:31.683227" },
  { id: "3600692e-0972-4e65-a9d7-13f23b9c4f95", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "33.25", currency: "CHF", description: "COOP", date: "2026-02-13", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-15 17:29:39.160322" },
  { id: "91974e6e-9056-474b-ac72-f345f3d258c9", category_id: "80cd5df3-6f05-423a-a945-b1dc584321b4", amount: "22.50", currency: "CHF", description: "Pressing Gottaz", date: "2026-01-27", store_id: "b991a67a-6b57-4414-95f2-2f0af8c9e315", is_recurring: false, created_at: "2026-02-15 17:30:50.960541" },
  { id: "de387c25-4d56-4326-9233-a4842c2b0693", category_id: "2eacf028-7970-4110-8298-d342728bce80", amount: "209.00", currency: "CHF", description: "Zimmerli Pyjamas", date: "2026-01-10", store_id: "1df9d00b-a0e7-4d29-ab49-90ef41bfef57", is_recurring: false, created_at: "2026-02-14 19:21:41.948334" },
  { id: "9e085c77-1419-46ac-bcbe-7d3eccdf4912", category_id: "8b971e94-31c7-433d-a080-dde98362c399", amount: "288.20", currency: "CHF", description: "Hausrat", date: "2026-02-12", notes: "Hausrat", store_id: "b78d5ff7-58e6-46aa-84b3-f99b28bcdca5", is_recurring: false, created_at: "2026-02-14 16:03:58.24941" },
  { id: "e727e8a0-7647-4ec0-b8b7-d21cdd5b0d57", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "11.25", currency: "CHF", description: "Food ezc", date: "2026-02-10", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-15 19:33:13.922194" },
  { id: "7b997aad-b690-4a34-a863-a7f967a260ba", category_id: "856116f9-309c-4a53-b2bc-8f6d21d24854", amount: "45.00", currency: "CHF", description: "Schweizer Paraplegik", date: "2026-02-16", store_id: "2f959de4-ea01-461a-99bd-de576e3c8902", is_recurring: true, recurrence_pattern: "yearly", recurrence_day: 1, created_at: "2026-02-15 20:36:27.65776" },
  { id: "255be843-bc12-4c7b-ad19-3a52fc2f0a37", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "12.90", currency: "CHF", description: "COOP", date: "2026-01-21", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-16 09:42:31.009367" },
  { id: "0b84ec80-24c1-46ff-9df4-22701c2b7d26", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "18.40", currency: "CHF", description: "Denner", date: "2026-01-22", store_id: "b6eadb9e-709a-4066-9ab5-64e2e346a190", is_recurring: false, created_at: "2026-02-16 09:43:30.986754" },
  { id: "a95cda5e-add5-4c66-b742-766edf87c34c", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "9.00", currency: "CHF", description: "Denner", date: "2026-02-16", store_id: "b6eadb9e-709a-4066-9ab5-64e2e346a190", is_recurring: false, created_at: "2026-02-16 16:05:10.99775" },
  { id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "32.20", currency: "CHF", description: "COOP", date: "2026-02-16", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-16 16:08:13.231548" },
  { id: "a280ad0c-481b-4256-b0b5-ca06d9082470", category_id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", amount: "2.00", currency: "CHF", description: "Morges Gare parking", date: "2026-02-16", store_id: "a5cc20bb-b1eb-470c-9162-12a305ae2079", is_recurring: false, created_at: "2026-02-16 19:16:40.276766" },
  { id: "7a51e32f-2574-4141-b3cc-fac1de772f26", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "8.20", currency: "CHF", description: "Kiss the ground", date: "2026-02-16", store_id: "7bdfc2fd-4781-4831-8cd7-a0b033d6fca2", is_recurring: false, created_at: "2026-02-16 19:17:36.79091" },
  { id: "dc753f0b-de1a-4a20-9423-237c4ce68637", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "6.90", currency: "CHF", description: "Amorino", date: "2026-02-16", store_id: "ad47d451-9521-4e8e-b56c-608497b81ac6", is_recurring: false, created_at: "2026-02-16 19:18:58.135811" },
  { id: "a07333be-f8db-4a78-818e-b52e15031f4c", category_id: "778def46-0e0d-4bcb-bcd2-bc0c31c974eb", amount: "44.33", currency: "CHF", description: "Fuel, 191880, 250.7  km", date: "2026-02-17", store_id: "e5cf369a-436b-4477-8af2-a1e4d76814f7", is_recurring: false, created_at: "2026-02-17 16:33:13.616014" },
  { id: "770c41d9-82ba-41a0-a552-8b6ce2fe10f1", category_id: "8aa8b675-d819-4139-b2be-0a8724aa85c5", amount: "300.00", currency: "CHF", description: "Box réorganisation ", date: "2026-02-19", store_id: null, is_recurring: false, created_at: "2026-02-19 10:23:32.257873" },
  { id: "62695a6f-abe9-4936-b5ec-cd5f40dccb96", category_id: "778def46-0e0d-4bcb-bcd2-bc0c31c974eb", amount: "83.73", currency: "CHF", description: "Friderici", date: "2026-02-19", store_id: "e5cf369a-436b-4477-8af2-a1e4d76814f7", is_recurring: false, created_at: "2026-02-19 18:31:30.894504" },
  { id: "a616179c-95d8-414c-9b50-def2edfd00d5", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "18.65", currency: "CHF", description: "COOP", date: "2026-02-19", store_id: "c6e54674-38b8-4c82-945b-8a6f9828e0b9", is_recurring: false, created_at: "2026-02-19 19:08:15.428941" },
  { id: "9bd1f56e-f51d-4362-bd90-b72ed5d66c6e", category_id: "21fb5295-c72a-4835-bbbd-0989042c3b25", amount: "39.70", currency: "CHF", description: "Ugreen charger", date: "2026-02-20", store_id: "945949d2-bcda-4048-b29c-9b19b378c151", is_recurring: false, created_at: "2026-02-20 13:18:38.150667" },
  { id: "05c6fc56-6e88-4054-9935-0d4b9bd9a3b8", category_id: "ed9f0579-49ef-41c4-bd44-05ecfda8488a", amount: "22.90", currency: "CHF", description: "Office supplies- A5 dividers a-z", date: "2026-02-20", store_id: "2a8b9d80-e157-4104-babe-86345dd4d4f5", is_recurring: false, created_at: "2026-02-20 13:42:40.850094" },
  { id: "ccc35729-2015-4648-8cc6-e03381d7bec7", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "5.50", currency: "CHF", description: "Chicken wing", date: "2026-02-20", store_id: "b477228c-a346-4416-89e9-bfcb48a34b4d", is_recurring: false, created_at: "2026-02-20 14:02:38.328981" },
  { id: "b96b3b3a-b37c-4c83-ae79-51658a5aca08", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "35.00", currency: "CHF", description: "Migros", date: "2026-02-20", store_id: "b477228c-a346-4416-89e9-bfcb48a34b4d", is_recurring: false, created_at: "2026-02-20 14:23:11.568553" },
  { id: "838da5c3-1a86-4864-86f9-127a6917d2ff", category_id: "6a5e69e4-9097-417d-8289-75f67a216606", amount: "210.90", currency: "CHF", description: "Martina's bike", date: "2026-02-20", store_id: "ba701d38-367a-4dc1-b591-999c7c7e5039", is_recurring: false, created_at: "2026-02-20 14:41:09.694736" },
  { id: "0050dcc8-a5d7-4643-9ed1-7eb8e52e6171", category_id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", amount: "16.00", currency: "CHF", description: "Parking Flon", date: "2026-02-20", store_id: "ed96718a-269c-439a-98d8-2d73a5d874ef", is_recurring: false, created_at: "2026-02-20 22:10:49.872506" },
  { id: "d3dfeba4-b7f7-4277-8d43-75fac59de8f4", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "25.00", currency: "CHF", description: "Restaurant . Rosa drnks", date: "2026-02-20", store_id: "eeaa48de-5376-4264-8777-07c21ef0c9f5", is_recurring: false, created_at: "2026-02-20 22:13:45.168679" },
  { id: "3d09c267-174b-4ee9-8fd7-8b68c0372b28", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "32.00", currency: "CHF", description: "Restaurant", date: "2026-02-20", store_id: "eeaa48de-5376-4264-8777-07c21ef0c9f5", is_recurring: false, created_at: "2026-02-20 22:17:26.549226" },
  { id: "d2d05054-5c8c-4f7d-acc3-459fed831ba9", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "23.50", currency: "CHF", description: "Restaurant: Frank's pizza", date: "2026-02-21", store_id: "eeaa48de-5376-4264-8777-07c21ef0c9f5", is_recurring: false, created_at: "2026-02-21 19:36:56.582357" },
];

const expenseItems = [
  { id: "0ba83ce1-a39d-459b-9731-29fb9529d6b2", expense_id: "53199e29-c25f-4530-8c45-ed76f0700f13", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "9.40", note: "oeufs suisses bio 6x53g" },
  { id: "e254a6c3-11e1-49b9-a8a7-d4f55a00744d", expense_id: "53199e29-c25f-4530-8c45-ed76f0700f13", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "13.50", note: "Sockeye MSC, tranches, 100g" },
  { id: "54e42e5a-0c7a-47b1-997b-758c15ddcfb8", expense_id: "47a1a6fe-28d0-4fd3-b409-b1108171c612", category_id: "856116f9-309c-4a53-b2bc-8f6d21d24854", amount: "5.95", note: "Aromasan eucalyptus globulus huile ess dans étui bio 15 ml" },
  { id: "01d705fc-d2b0-4713-9e85-45c33b1116e8", expense_id: "61e54e2b-a32b-4407-aa26-4a27c2934355", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "11.00", note: "Article (2 pcs)" },
  { id: "7b3b8453-f529-4d9b-844d-a41f5945def8", expense_id: "61e54e2b-a32b-4407-aa26-4a27c2934355", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "4.50", note: "PATIFICIO LINGUINE" },
  { id: "f52b73a4-e7b2-4466-8cbd-c393f739dd2c", expense_id: "34ce4a2d-e308-41ce-865a-606685524317", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "5.75", note: "Lardons fumés" },
  { id: "c4c4d0ef-ac25-4263-83f9-e214cead138d", expense_id: "34ce4a2d-e308-41ce-865a-606685524317", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "2.95", note: "Lait cru" },
  { id: "ee385b7d-75fb-49b1-90a1-bf35521612d8", expense_id: "34ce4a2d-e308-41ce-865a-606685524317", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "1.00", note: "Consigne (deposit)" },
  { id: "b9f26a7e-fec7-462a-9eb9-fb64f0d68d2d", expense_id: "9f91ee67-fb62-4ac2-8ef0-aae417a2eeb5", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "13.95", note: "DAMMANN ROOIBOS ORIENTAL BOITE" },
  { id: "eaf3dedd-2351-4d40-a255-0b755d76115d", expense_id: "9f91ee67-fb62-4ac2-8ef0-aae417a2eeb5", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "16.95", note: "Rio Napo Chocolat chaud perles" },
  { id: "cac6830e-f054-484e-b5dc-defe30c682ef", expense_id: "f0378325-083d-4764-bda5-ea2bd1825382", category_id: "80cd5df3-6f05-423a-a945-b1dc584321b4", amount: "4.50", note: "Chemise S/C" },
  { id: "ceb5bc26-c9fc-4ecc-ac11-42d328338a28", expense_id: "8fa31c39-4445-474f-8a12-2788f0d09b0d", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "9.40", note: "oeufs suisses bio 6x53g" },
  { id: "bbefdc5e-088e-4c98-a627-656bbdd74b22", expense_id: "8fa31c39-4445-474f-8a12-2788f0d09b0d", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "13.50", note: "Sockeye MSC, tranches, 100g" },
  { id: "95cc036d-a8c1-47e7-8af1-38e8313d0c1e", expense_id: "6e3caf6d-89f1-4eeb-b1ba-1b16ea22e279", category_id: "e993d006-6f50-490e-9d2d-d36453d9fd4e", amount: "14.95", note: "Clé à molette" },
  { id: "bcba93ff-4e0c-4b78-a3c8-a9a12d82421e", expense_id: "6e3caf6d-89f1-4eeb-b1ba-1b16ea22e279", category_id: "e993d006-6f50-490e-9d2d-d36453d9fd4e", amount: "8.70", note: "Clé à fourche" },
  { id: "81053ce2-b63a-4560-8163-44ef03b2f6f1", expense_id: "0e280d78-0dce-49ca-b7fe-62af281b89b1", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "14.95", note: "Le Grand Croc (single item on receipt)" },
  { id: "fd95d353-18b9-4d34-acdd-d63cefa2f604", expense_id: "aba3a2d1-c3bb-494d-8f79-b74fa2d45a3f", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "2.40", note: "Croissant (jambon)" },
  { id: "56c885d8-09f2-4a5e-bb7b-86abec78a698", expense_id: "aba3a2d1-c3bb-494d-8f79-b74fa2d45a3f", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "2.95", note: "Bio baguette paysan" },
  { id: "778bd4ed-d976-4c30-aa3a-710946b68475", expense_id: "aba3a2d1-c3bb-494d-8f79-b74fa2d45a3f", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "11.35", note: "Burger Angus" },
  { id: "27a1f3fa-2b29-4a31-b443-3c0192096a4e", expense_id: "aba3a2d1-c3bb-494d-8f79-b74fa2d45a3f", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "11.95", note: "Oro cafe en grains (1)" },
  { id: "e5e7053a-ae27-43bc-97f4-7ebf855d7792", expense_id: "aba3a2d1-c3bb-494d-8f79-b74fa2d45a3f", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "11.95", note: "Oro cafe en grains (2)" },
  { id: "ee647089-2b3f-4e0d-8d78-f1ae805f90db", expense_id: "cc758f72-d31a-47aa-835c-87bca0ab6292", category_id: "3af17d53-e377-4b92-a307-320dc91cac51", amount: "14.55", note: "Resyl plus gouttes fl 30 ml" },
  { id: "e5b60b9a-2f86-4018-abab-8405f16cf1b0", expense_id: "13b3957a-76a3-4383-9c37-e47e3d961a4e", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "9.40", note: "Oeufs suisses bio 6x53g" },
  { id: "8b52174a-3f32-4f4a-bafc-be78ae06049d", expense_id: "13b3957a-76a3-4383-9c37-e47e3d961a4e", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "13.50", note: "Sockeye MSC, tranches, 100g" },
  { id: "0582061d-f7c4-4f48-b3dc-4484d430d130", expense_id: "9e86fc32-3cae-43ae-8e94-da28e1beb6ca", category_id: "856116f9-309c-4a53-b2bc-8f6d21d24854", amount: "37.90", note: "PowerFood - Creatine Powder (500g Dose, Creapure®) Neutral" },
  { id: "83c716c3-de54-4b95-bcf9-2413147e71aa", expense_id: "0e37fe67-c001-4346-8cf8-936118a0f689", category_id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", amount: "30.00", note: "Pieces (Pièces)" },
  { id: "8708c65c-5585-407c-8036-5ef7b97b3edd", expense_id: "3600692e-0972-4e65-a9d7-13f23b9c4f95", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "33.25", note: "Groceries (7 items, individual lines not legible)" },
  { id: "0ca68582-03b8-4dd7-b3cc-4ad64affcfa8", expense_id: "91974e6e-9056-474b-ac72-f345f3d258c9", category_id: "80cd5df3-6f05-423a-a945-b1dc584321b4", amount: "22.50", note: "Chemise S/C (5)" },
  { id: "051838bc-ee3c-4136-b2fe-9be147316f31", expense_id: "e727e8a0-7647-4ec0-b8b7-d21cdd5b0d57", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "2.40", note: "croissant au jambon" },
  { id: "c5174008-7289-4df7-a423-9c4623caf932", expense_id: "e727e8a0-7647-4ec0-b8b7-d21cdd5b0d57", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "3.30", note: "Bio Parmigiano Regg" },
  { id: "9437c1c5-9bbf-4a30-8fda-0b13d324a156", expense_id: "e727e8a0-7647-4ec0-b8b7-d21cdd5b0d57", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "5.55", note: "Bio lardons dés" },
  { id: "ab0afe63-121d-4aef-ae4c-2fac550342e9", expense_id: "7b997aad-b690-4a34-a863-a7f967a260ba", category_id: "856116f9-309c-4a53-b2bc-8f6d21d24854", amount: "45.00", note: "Mitgliedschaftsbeitrag / Erneuerung - Gönner-Vereinigung der Schweizer Paraplegiker-Stiftung" },
  { id: "7c3ba38c-afdd-4018-aa37-6258417e56c5", expense_id: "255be843-bc12-4c7b-ad19-3a52fc2f0a37", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "2.95", note: "FSI Mousse au choco" },
  { id: "2c52b550-2bdf-433e-8c71-7a01acd9db71", expense_id: "255be843-bc12-4c7b-ad19-3a52fc2f0a37", category_id: "69aeeca3-6f73-4de2-8c1a-91d302f46927", amount: "9.95", note: "Lafitte Lauzac (discounted)" },
  { id: "1e134a93-dd37-4c3b-8dd9-d923f7c30547", expense_id: "0b84ec80-24c1-46ff-9df4-22701c2b7d26", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "9.00", note: "Sockeye MSC, tranches, 100g" },
  { id: "50c66552-8a66-4dd2-8104-82a1ebfdd420", expense_id: "0b84ec80-24c1-46ff-9df4-22701c2b7d26", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "9.40", note: "Oeufs suisses bio 6x53g" },
  { id: "e3e91b46-e391-4452-9d6e-1e4a3fd80ee4", expense_id: "a95cda5e-add5-4c66-b742-766edf87c34c", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "9.00", note: "Sockeye MSC, tranches, 100g (2 x 4.50 CHF)" },
  { id: "d2fc74a9-638a-4954-b2ad-8513fef698d6", expense_id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "2.95", note: "Calzone Prosciutto" },
  { id: "6ed455f3-d34f-4496-a47d-819e57dafa94", expense_id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "5.90", note: "Pain protéiné 250G" },
  { id: "8bccf56c-1649-4b03-9bdb-330c8e64b796", expense_id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "2.95", note: "CNP Bio Yogourt" },
  { id: "416bf4f7-1447-463b-90eb-46c373114156", expense_id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "5.30", note: "Bio lardons dés" },
  { id: "1616116a-56bd-4a42-bdfc-454c2ae2a0f8", expense_id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "3.50", note: "Rummo Arrab. 340G" },
  { id: "6567da03-dc00-4fb0-875c-0678501bbc88", expense_id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "7.65", note: "Beffroi Barcail St (discount applied)" },
  { id: "3b0952dd-34cc-4449-930d-a1b2c3ddb24c", expense_id: "62db69bc-5e8d-4ee3-852e-1ff1ef653288", category_id: "ade47ad6-be82-47e3-8e26-1de108f28893", amount: "3.95", note: "Sensation 3 plis 4R (toilet paper)" },
  { id: "418664d4-0b3c-4c4e-9dce-9d35905c1639", expense_id: "a280ad0c-481b-4256-b0b5-ca06d9082470", category_id: "eb67f4ee-cf11-40b4-8401-35521b70665e", amount: "2.00", note: "Ticket de stat. horaire (parking)" },
  { id: "9bac3783-c10c-4f4f-a6af-8f8bfe781be6", expense_id: "7a51e32f-2574-4141-b3cc-fac1de772f26", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "2.95", note: "Lait cru" },
  { id: "21e13bee-7370-45dc-9400-654b1bc258b8", expense_id: "7a51e32f-2574-4141-b3cc-fac1de772f26", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "5.25", note: "Kefir de chevre" },
  { id: "a53e69de-3d2e-44e1-a232-939ed8e9f15e", expense_id: "dc753f0b-de1a-4a20-9423-237c4ce68637", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "6.90", note: "Chocolat chaud" },
  { id: "475878e4-5c3a-4211-a215-c39bc7cc8e99", expense_id: "a07333be-f8db-4a78-818e-b52e15031f4c", category_id: "70389f8e-c0f2-4fd5-9f12-195cc19f48b3", amount: "44.33", note: "Sans plomb 95 (fuel)" },
  { id: "459bfe75-8dfe-47ad-bce7-feb33304bf40", expense_id: "62695a6f-abe9-4936-b5ec-cd5f40dccb96", category_id: "778def46-0e0d-4bcb-bcd2-bc0c31c974eb", amount: "83.73", note: "Sans plomb 95 (unleaded petrol), 55.49 L @ CHF 1.509/L" },
  { id: "83cf5b72-66ac-4f30-a925-2e0fd0e5cf7e", expense_id: "a616179c-95d8-414c-9b50-def2edfd00d5", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "1.80", note: "Pt pain au choco" },
  { id: "414ae3eb-6638-4316-9491-1766a6284c8c", expense_id: "a616179c-95d8-414c-9b50-def2edfd00d5", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "7.90", note: "Bio Parmigiano Regg" },
  { id: "759999e1-8639-4e27-99e4-6727c5dca2d6", expense_id: "a616179c-95d8-414c-9b50-def2edfd00d5", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "8.95", note: "Roux Haut Medoc (wine)" },
  { id: "7da870a2-f02a-498b-b3b6-70da6035daae", expense_id: "9bd1f56e-f51d-4362-bd90-b72ed5d66c6e", category_id: "e993d006-6f50-490e-9d2d-d36453d9fd4e", amount: "39.70", note: "Ugreen Nexode (20000 mAh, 100 W, 72 Wh)" },
  { id: "1b0387e5-65d9-41f4-9965-0fd04fbf7231", expense_id: "05c6fc56-6e88-4054-9935-0d4b9bd9a3b8", category_id: "ed9f0579-49ef-41c4-bd44-05ecfda8488a", amount: "22.90", note: "Carte-guides A5" },
  { id: "6cffe4a9-b0b8-44a9-86e3-936bf2931001", expense_id: "b96b3b3a-b37c-4c83-ae79-51658a5aca08", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "1.70", note: "Croissant au jambon" },
  { id: "861c9a80-5577-4165-8194-9106cc85cd01", expense_id: "b96b3b3a-b37c-4c83-ae79-51658a5aca08", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "23.10", note: "MClass MSC sardines" },
  { id: "10939f69-68e6-4e4f-a7cf-0418c9ed7221", expense_id: "b96b3b3a-b37c-4c83-ae79-51658a5aca08", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "3.20", note: "YOU pain protein" },
  { id: "6d85e349-e09d-4655-aa04-e8a3155e94b1", expense_id: "b96b3b3a-b37c-4c83-ae79-51658a5aca08", category_id: "f69e819a-ef15-4e4d-b9b8-a970330f6539", amount: "7.00", note: "Grenade" },
  { id: "441be6cd-d28d-4bb1-a4d6-14e705b60e9d", expense_id: "0050dcc8-a5d7-4643-9ed1-7eb8e52e6171", category_id: "eb67f4ee-cf11-40b4-8401-35521b70665e", amount: "16.00", note: "Parking du Centre - Flon (ticket horaire, durée 3h11)" },
  { id: "9290a2bb-3f96-43e8-b872-3b82d86fe084", expense_id: "d3dfeba4-b7f7-4277-8d43-75fac59de8f4", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "6.00", note: "Red Ale 0.25" },
  { id: "dfcd1422-b3fa-4a1e-87ca-a756403bf732", expense_id: "d3dfeba4-b7f7-4277-8d43-75fac59de8f4", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "16.00", note: "Prosecco 1 dl (2 x 8.00)" },
  { id: "a5a8cb58-a8dc-4b50-90d3-85893b847530", expense_id: "3d09c267-174b-4ee9-8fd7-8b68c0372b28", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "21.50", note: "FORESTIERE" },
  { id: "a46305c5-b239-4c3a-9c21-d886e00a3b28", expense_id: "3d09c267-174b-4ee9-8fd7-8b68c0372b28", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "7.90", note: "CERVOISE" },
  { id: "2ba8d2ff-c096-4669-90f4-18b2405c3ec0", expense_id: "d2d05054-5c8c-4f7d-acc3-459fed831ba9", category_id: "43b40587-56bd-43cb-a529-01db5019bc5e", amount: "23.50", note: "Napolitaine (merguez)" },
];

const feedback = [
  { id: "b9bda10b-03e7-4a8e-a23f-c4f89b5557ed", type: "feature", subject: "Feature 1", message: "Feature 1 desc.", status: "new", created_at: "2026-02-12 08:50:12.78935", ticket_number: "FR0002" },
  { id: "29428ecb-1b21-495c-8a9a-84a37c979680", type: "support", subject: "Issue 1", message: "Issue 1 desc.", status: "new", created_at: "2026-02-12 08:50:56.856771", ticket_number: "SP0001" },
  { id: "9f766cee-6c9a-46a2-97b0-3a14b6e82565", type: "feature", subject: "Receipt image storage for tax & warranty purposes", message: "Feature request from beta tester (in person): Allow users to save receipt images (not just scan them) for tax office requests and warranty proof. Proposed approach: (1) Tiered storage allowance per subscription plan with first X MB free, (2) Show remaining space when offering to save during scan, (3) Warning at configurable threshold (default 90%), (4) Clear disclaimer that Xtrak takes no responsibility for stored images, (5) Export function for users to download their receipt images regularly, (6) Encourage periodic exports. Target users: freelancers and anyone needing to keep receipt records.", status: "new", created_at: "2026-02-15 20:07:51.087715", ticket_number: "FR0006" },
];

export async function migrateData(): Promise<string> {
  const log: string[] = [];

  try {
    const existingExpenses = await db.execute(sql`SELECT COUNT(*) as cnt FROM expenses WHERE user_id = ${USER_ID}`);
    const expCount = parseInt(String((existingExpenses as any).rows[0].cnt));
    if (expCount > 0) {
      return "Migration skipped: expenses already exist for this user.";
    }

    await db.execute(sql`DELETE FROM expense_items WHERE expense_id IN (SELECT id FROM expenses WHERE user_id = ${USER_ID})`);
    await db.execute(sql`DELETE FROM expenses WHERE user_id = ${USER_ID}`);
    await db.execute(sql`DELETE FROM categories WHERE user_id = ${USER_ID}`);
    await db.execute(sql`DELETE FROM stores WHERE user_id = ${USER_ID}`);
    log.push("Cleared existing auto-created data");

    for (const cat of categories.filter(c => !c.parent_id)) {
      await db.execute(sql`INSERT INTO categories (id, user_id, name, icon, color, is_default, parent_id) VALUES (${cat.id}, ${USER_ID}, ${cat.name}, ${cat.icon}, ${cat.color}, ${cat.is_default}, NULL) ON CONFLICT (id) DO NOTHING`);
    }
    for (const cat of categories.filter(c => c.parent_id)) {
      await db.execute(sql`INSERT INTO categories (id, user_id, name, icon, color, is_default, parent_id) VALUES (${cat.id}, ${USER_ID}, ${cat.name}, ${cat.icon}, ${cat.color}, ${cat.is_default}, ${cat.parent_id}) ON CONFLICT (id) DO NOTHING`);
    }
    log.push(`Inserted ${categories.length} categories`);

    for (const store of stores) {
      await db.execute(sql`INSERT INTO stores (id, user_id, name, is_default) VALUES (${store.id}, ${USER_ID}, ${store.name}, ${store.is_default}) ON CONFLICT (id) DO NOTHING`);
    }
    log.push(`Inserted ${stores.length} stores`);

    for (const exp of expenses) {
      await db.execute(sql`INSERT INTO expenses (id, user_id, category_id, amount, currency, description, date, notes, store_id, member_id, is_recurring, recurrence_pattern, recurrence_day, created_at) VALUES (${exp.id}, ${USER_ID}, ${exp.category_id}, ${exp.amount}, ${exp.currency}, ${exp.description}, ${exp.date}, ${exp.notes || null}, ${exp.store_id}, NULL, ${exp.is_recurring}, ${exp.recurrence_pattern || null}, ${exp.recurrence_day || null}, ${exp.created_at}) ON CONFLICT (id) DO NOTHING`);
    }
    log.push(`Inserted ${expenses.length} expenses`);

    for (const item of expenseItems) {
      await db.execute(sql`INSERT INTO expense_items (id, expense_id, category_id, amount, note) VALUES (${item.id}, ${item.expense_id}, ${item.category_id}, ${item.amount}, ${item.note}) ON CONFLICT (id) DO NOTHING`);
    }
    log.push(`Inserted ${expenseItems.length} expense items`);

    for (const fb of feedback) {
      await db.execute(sql`INSERT INTO feedback (id, user_id, type, subject, message, status, created_at, ticket_number) VALUES (${fb.id}, ${USER_ID}, ${fb.type}, ${fb.subject}, ${fb.message}, ${fb.status}, ${fb.created_at}, ${fb.ticket_number}) ON CONFLICT (id) DO NOTHING`);
    }
    log.push(`Inserted ${feedback.length} feedback items`);

    await db.execute(sql`INSERT INTO referral_codes (id, user_id, code, created_at) VALUES ('79cbb7d3-3dc7-490f-b1db-e801a3c5186b', ${USER_ID}, 'ZV5WLMPJ', '2026-02-12 10:01:56.731273') ON CONFLICT (id) DO NOTHING`);
    log.push("Inserted referral code");

    return "Migration complete: " + log.join(", ");
  } catch (error: any) {
    return "Migration error: " + error.message + "\nProgress: " + log.join(", ");
  }
}
