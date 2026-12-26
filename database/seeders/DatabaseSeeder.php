<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\Supplier;
use App\Models\User;
use App\Services\InventoryService;
use App\Services\PurchaseService;
use App\Services\SaleService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Default Philippine Localization & Business Settings
        Setting::setMany(Setting::defaults());

        // 2. Payment Methods (Philippine local methods)
        $paymentMethods = [
            ['name' => 'Cash', 'code' => 'cash', 'requires_reference' => false, 'sort_order' => 1],
            ['name' => 'GCash', 'code' => 'gcash', 'requires_reference' => true, 'sort_order' => 2],
            ['name' => 'Maya', 'code' => 'maya', 'requires_reference' => true, 'sort_order' => 3],
            ['name' => 'Debit / Credit Card', 'code' => 'card', 'requires_reference' => true, 'sort_order' => 4],
            ['name' => 'Bank Transfer (InstaPay)', 'code' => 'bank_transfer', 'requires_reference' => true, 'sort_order' => 5],
        ];

        $methodsByCode = [];
        foreach ($paymentMethods as $pm) {
            $methodsByCode[$pm['code']] = PaymentMethod::updateOrCreate(
                ['code' => $pm['code']],
                $pm + ['is_active' => true]
            );
        }

        // 3. Stores
        $makati = Store::updateOrCreate(
            ['code' => 'MKT-01'],
            [
                'name' => 'Makati Flagship Branch',
                'address' => '128 Ayala Avenue, Bel-Air, Makati City, Metro Manila',
                'phone' => '+63 2 8890 1234',
                'email' => 'makati@cyberwrath.tech',
                'is_active' => true,
            ]
        );

        $qc = Store::updateOrCreate(
            ['code' => 'QCT-02'],
            [
                'name' => 'Quezon City North Branch',
                'address' => '45 Tomas Morato Ave., Diliman, Quezon City, Metro Manila',
                'phone' => '+63 2 8412 5678',
                'email' => 'qc@cyberwrath.tech',
                'is_active' => true,
            ]
        );

        $cebu = Store::updateOrCreate(
            ['code' => 'CEB-03'],
            [
                'name' => 'Cebu IT Park Branch',
                'address' => '2F Central Bloc, Cebu IT Park, Apas, Cebu City',
                'phone' => '+63 32 412 9012',
                'email' => 'cebu@cyberwrath.tech',
                'is_active' => true,
            ]
        );

        $stores = [$makati, $qc, $cebu];

        // 4. Users across all 4 roles
        $admin = User::updateOrCreate(
            ['username' => 'admin'],
            [
                'name' => 'Juan Dela Cruz',
                'email' => 'admin@cyberwrath.tech',
                'phone' => '+63 917 100 0001',
                'password' => 'admin123',
                'role' => User::ROLE_ADMIN,
                'is_active' => true,
            ]
        );

        $managerMakati = User::updateOrCreate(
            ['username' => 'manager'],
            [
                'name' => 'Maria Clara Santos',
                'email' => 'manager@cyberwrath.tech',
                'phone' => '+63 917 100 0002',
                'password' => 'manager123',
                'role' => User::ROLE_MANAGER,
                'is_active' => true,
            ]
        );
        $managerMakati->stores()->sync([$makati->id, $qc->id]);

        $cashierMakati = User::updateOrCreate(
            ['username' => 'cashier'],
            [
                'name' => 'Jose Rizalino Reyes',
                'email' => 'cashier@cyberwrath.tech',
                'phone' => '+63 917 100 0003',
                'password' => 'cashier123',
                'role' => User::ROLE_CASHIER,
                'is_active' => true,
            ]
        );
        $cashierMakati->stores()->sync([$makati->id]);

        $inventoryStaff = User::updateOrCreate(
            ['username' => 'inventory'],
            [
                'name' => 'Ana Patricia Mendoza',
                'email' => 'inventory@cyberwrath.tech',
                'phone' => '+63 917 100 0004',
                'password' => 'inventory123',
                'role' => User::ROLE_INVENTORY_STAFF,
                'is_active' => true,
            ]
        );
        $inventoryStaff->stores()->sync([$makati->id, $qc->id, $cebu->id]);

        $cebuCashier = User::updateOrCreate(
            ['username' => 'cebu_cashier'],
            [
                'name' => 'Carlo Villanueva',
                'email' => 'carlo@cyberwrath.tech',
                'phone' => '+63 917 100 0005',
                'password' => 'cashier123',
                'role' => User::ROLE_CASHIER,
                'is_active' => true,
            ]
        );
        $cebuCashier->stores()->sync([$cebu->id]);

        // 5. Categories & Brands
        $categoryNames = [
            'Beverages' => 'Coffee, bottled drinks, and powdered beverages',
            'Snacks & Biscuits' => 'Chips, crackers, and local snacks',
            'Canned & Instant Goods' => 'Noodles, sardines, and pantry staples',
            'Personal Care' => 'Bath, oral care, and grooming essentials',
            'Household Essentials' => 'Detergents, dishwashing, and cleaning supplies',
            'Rice & Grains' => 'Premium rice varieties and pantry grains',
        ];

        $categories = [];
        foreach ($categoryNames as $name => $desc) {
            $categories[$name] = Category::updateOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'description' => $desc]
            );
        }

        $brandNames = ['Kopiko', 'Jack n Jill', 'Lucky Me!', 'Century', 'Safeguard', 'Joy', 'San Miguel', 'Jasmine Gold'];
        $brands = [];
        foreach ($brandNames as $name) {
            $brands[$name] = Brand::updateOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name]
            );
        }

        // 6. Products (Philippine retail catalog in PHP)
        $productDefs = [
            ['name' => 'Kopiko Blanca 3-in-1 Coffee (10s)', 'sku' => 'BEV-KOP-001', 'barcode' => '4800016644801', 'cat' => 'Beverages', 'brand' => 'Kopiko', 'cost' => 72.00, 'price' => 95.00, 'threshold' => 15, 'unit' => 'pack', 'stock' => [48, 30, 22]],
            ['name' => 'San Miguel Bottled Water 500ml', 'sku' => 'BEV-SMW-002', 'barcode' => '4800016644802', 'cat' => 'Beverages', 'brand' => 'San Miguel', 'cost' => 11.00, 'price' => 20.00, 'threshold' => 24, 'unit' => 'bottle', 'stock' => [120, 85, 60]],
            ['name' => 'Piattos Cheese Supersized 85g', 'sku' => 'SNK-JNJ-003', 'barcode' => '4800016644803', 'cat' => 'Snacks & Biscuits', 'brand' => 'Jack n Jill', 'cost' => 31.50, 'price' => 45.00, 'threshold' => 12, 'unit' => 'pack', 'stock' => [40, 8, 25]],
            ['name' => 'SkyFlakes Crackers Single Pack 10s', 'sku' => 'SNK-JNJ-004', 'barcode' => '4800016644804', 'cat' => 'Snacks & Biscuits', 'brand' => 'Jack n Jill', 'cost' => 58.00, 'price' => 78.00, 'threshold' => 10, 'unit' => 'pack', 'stock' => [32, 18, 6]],
            ['name' => 'Lucky Me! Pancit Canton Calamansi (6s)', 'sku' => 'INS-LKM-005', 'barcode' => '4800016644805', 'cat' => 'Canned & Instant Goods', 'brand' => 'Lucky Me!', 'cost' => 76.00, 'price' => 98.00, 'threshold' => 15, 'unit' => 'pack', 'stock' => [65, 42, 30]],
            ['name' => 'Century Tuna Flakes in Oil 180g', 'sku' => 'CAN-CTY-006', 'barcode' => '4800016644806', 'cat' => 'Canned & Instant Goods', 'brand' => 'Century', 'cost' => 34.00, 'price' => 48.00, 'threshold' => 20, 'unit' => 'can', 'stock' => [12, 38, 28]],
            ['name' => 'Safeguard Pure White Bath Soap 130g', 'sku' => 'PRC-SFG-007', 'barcode' => '4800016644807', 'cat' => 'Personal Care', 'brand' => 'Safeguard', 'cost' => 42.00, 'price' => 58.00, 'threshold' => 12, 'unit' => 'bar', 'stock' => [50, 26, 9]],
            ['name' => 'Joy Dishwashing Liquid Lemon 475ml', 'sku' => 'HHD-JOY-008', 'barcode' => '4800016644808', 'cat' => 'Household Essentials', 'brand' => 'Joy', 'cost' => 88.00, 'price' => 118.00, 'threshold' => 10, 'unit' => 'bottle', 'stock' => [7, 22, 19]],
            ['name' => 'Jasmine Gold Dinorado Rice 5kg', 'sku' => 'GRN-JSM-009', 'barcode' => '4800016644809', 'cat' => 'Rice & Grains', 'brand' => 'Jasmine Gold', 'cost' => 265.00, 'price' => 335.00, 'threshold' => 8, 'unit' => 'sack', 'stock' => [24, 14, 5]],
            ['name' => 'Kopiko Lucky Day Iced Coffee 180ml', 'sku' => 'BEV-KOP-010', 'barcode' => '4800016644810', 'cat' => 'Beverages', 'brand' => 'Kopiko', 'cost' => 21.00, 'price' => 32.00, 'threshold' => 20, 'unit' => 'bottle', 'stock' => [55, 11, 34]],
        ];

        $inventoryService = app(InventoryService::class);
        $products = [];
        $hasInitialMovements = StockMovement::query()->exists();

        foreach ($productDefs as $def) {
            $product = Product::updateOrCreate(
                ['sku' => $def['sku']],
                [
                    'name' => $def['name'],
                    'barcode' => $def['barcode'],
                    'category_id' => $categories[$def['cat']]->id,
                    'brand_id' => $brands[$def['brand']]->id,
                    'purchase_price' => $def['cost'],
                    'selling_price' => $def['price'],
                    'low_stock_threshold' => $def['threshold'],
                    'unit' => $def['unit'],
                    'is_active' => true,
                ]
            );
            $products[] = $product;

            if (! $hasInitialMovements) {
                foreach ($stores as $idx => $store) {
                    $inventoryService->adjustStock(
                        store: $store,
                        product: $product,
                        user: $admin,
                        quantityChange: $def['stock'][$idx],
                        type: StockMovement::TYPE_INITIAL_STOCK,
                        notes: 'Initial store opening inventory',
                        reorderLevel: $def['threshold'],
                    );
                }
            }
        }

        // 7. Suppliers
        $supplierMetro = Supplier::updateOrCreate(
            ['name' => 'Metro Manila FMCG Distributors Inc.'],
            [
                'contact_person' => 'Roberto Tan',
                'phone' => '+63 2 8555 2100',
                'email' => 'orders@metrofmcg.ph',
                'address' => 'Pasig Boulevard, Pasig City, Metro Manila',
                'is_active' => true,
            ]
        );

        $supplierVisayas = Supplier::updateOrCreate(
            ['name' => 'Visayas Wholesale Trading Corp.'],
            [
                'contact_person' => 'Liza Uy',
                'phone' => '+63 32 231 4455',
                'email' => 'sales@visayastrading.ph',
                'address' => 'Mandaue North Reclamation Area, Cebu',
                'is_active' => true,
            ]
        );

        // 8. Sample Purchases & Sales (only seed once so repeated seeding stays idempotent)
        if (! Sale::query()->exists()) {
            $purchaseService = app(PurchaseService::class);
            $purchaseService->createPurchase($makati, $supplierMetro, $inventoryStaff, [
                'purchase_date' => now()->subDays(5)->toDateString(),
                'notes' => 'Weekly Makati restock delivery',
                'receive_now' => true,
                'items' => [
                    ['product_id' => $products[0]->id, 'quantity_ordered' => 20, 'unit_cost' => 72.00],
                    ['product_id' => $products[4]->id, 'quantity_ordered' => 25, 'unit_cost' => 76.00],
                ],
            ]);

            $purchaseService->createPurchase($cebu, $supplierVisayas, $inventoryStaff, [
                'purchase_date' => now()->subDays(1)->toDateString(),
                'notes' => 'Pending Cebu shipment',
                'receive_now' => false,
                'items' => [
                    ['product_id' => $products[8]->id, 'quantity_ordered' => 15, 'unit_cost' => 265.00],
                    ['product_id' => $products[3]->id, 'quantity_ordered' => 20, 'unit_cost' => 58.00],
                ],
            ]);

            // Sample Stock Transfer
            $inventoryService->transferStock(
                fromStore: $makati,
                toStore: $qc,
                items: [
                    ['product_id' => $products[1]->id, 'quantity' => 10],
                ],
                user: $inventoryStaff,
                notes: 'Branch rebalancing transfer to QC',
            );

            // Sample Sales across stores & days
            $saleService = app(SaleService::class);

            $sampleSales = [
                [
                    'store' => $makati,
                    'user' => $cashierMakati,
                    'customer_name' => 'Walk-in Customer',
                    'sold_at' => now()->subDays(4)->setTime(10, 15),
                    'method' => 'cash',
                    'items' => [
                        ['product_id' => $products[0]->id, 'quantity' => 2],
                        ['product_id' => $products[2]->id, 'quantity' => 3],
                    ],
                ],
                [
                    'store' => $qc,
                    'user' => $managerMakati,
                    'customer_name' => 'Elena Bautista',
                    'sold_at' => now()->subDays(3)->setTime(14, 30),
                    'method' => 'gcash',
                    'ref' => 'GCASH-9028311',
                    'items' => [
                        ['product_id' => $products[8]->id, 'quantity' => 2],
                        ['product_id' => $products[4]->id, 'quantity' => 2],
                    ],
                ],
                [
                    'store' => $cebu,
                    'user' => $cebuCashier,
                    'customer_name' => 'Mark Lim',
                    'sold_at' => now()->subDays(2)->setTime(16, 45),
                    'method' => 'maya',
                    'ref' => 'MAYA-7741209',
                    'items' => [
                        ['product_id' => $products[6]->id, 'quantity' => 4],
                        ['product_id' => $products[7]->id, 'quantity' => 2],
                    ],
                ],
                [
                    'store' => $makati,
                    'user' => $cashierMakati,
                    'customer_name' => 'Walk-in Customer',
                    'sold_at' => now()->subDays(1)->setTime(11, 20),
                    'method' => 'cash',
                    'items' => [
                        ['product_id' => $products[1]->id, 'quantity' => 6],
                        ['product_id' => $products[9]->id, 'quantity' => 5],
                    ],
                ],
                [
                    'store' => $makati,
                    'user' => $cashierMakati,
                    'customer_name' => 'Rosa Mendoza',
                    'sold_at' => now()->setTime(9, 10),
                    'method' => 'gcash',
                    'ref' => 'GCASH-9940123',
                    'items' => [
                        ['product_id' => $products[8]->id, 'quantity' => 1],
                        ['product_id' => $products[5]->id, 'quantity' => 3],
                        ['product_id' => $products[0]->id, 'quantity' => 1],
                    ],
                ],
                [
                    'store' => $qc,
                    'user' => $managerMakati,
                    'customer_name' => 'Walk-in Customer',
                    'sold_at' => now()->setTime(10, 5),
                    'method' => 'cash',
                    'items' => [
                        ['product_id' => $products[3]->id, 'quantity' => 2],
                        ['product_id' => $products[4]->id, 'quantity' => 3],
                    ],
                ],
            ];

            foreach ($sampleSales as $s) {
                $total = 0;
                foreach ($s['items'] as $it) {
                    $prod = collect($products)->firstWhere('id', $it['product_id']);
                    $total += ((float) $prod->selling_price) * $it['quantity'];
                }

                $saleService->createSale($s['store'], $s['user'], [
                    'customer_name' => $s['customer_name'],
                    'sold_at' => $s['sold_at'],
                    'items' => $s['items'],
                    'payments' => [
                        [
                            'payment_method_id' => $methodsByCode[$s['method']]->id,
                            'amount' => $total,
                            'reference_number' => $s['ref'] ?? null,
                        ],
                    ],
                ]);
            }
        }
    }
}
