<?php

use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
});

test('guests are redirected away from protected pages', function () {
    $this->get('/dashboard')->assertRedirect('/');
    $this->get('/pos')->assertRedirect('/');
    $this->get('/stores')->assertRedirect('/');
    $this->get('/products')->assertRedirect('/');
    $this->get('/inventory')->assertRedirect('/');
    $this->get('/users')->assertRedirect('/');
    $this->get('/settings')->assertRedirect('/');
});

test('the login screen renders as an inertia page', function () {
    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Auth/Login'));
});

test('admin logs in and lands on dashboard while cashier lands on pos', function () {
    User::factory()->admin()->create([
        'username' => 'admin_user',
        'password' => 'secret123',
    ]);

    $this->post('/login', [
        'username' => 'admin_user',
        'password' => 'secret123',
    ])->assertRedirect('/dashboard');

    $this->assertAuthenticated();
    $this->post('/logout')->assertRedirect('/');

    User::factory()->cashier()->create([
        'username' => 'cashier_user',
        'password' => 'secret123',
    ]);

    $this->post('/login', [
        'username' => 'cashier_user',
        'password' => 'secret123',
    ])->assertRedirect('/pos');
});

test('inactive users cannot log in', function () {
    User::factory()->cashier()->create([
        'username' => 'disabled_user',
        'password' => 'secret123',
        'is_active' => false,
    ]);

    $this->post('/login', [
        'username' => 'disabled_user',
        'password' => 'secret123',
    ])->assertSessionHasErrors('username');

    $this->assertGuest();
});

test('invalid credentials return a validation error', function () {
    User::factory()->admin()->create([
        'username' => 'admin',
        'password' => 'password',
    ]);

    $this->post('/login', [
        'username' => 'admin',
        'password' => 'wrong-password',
    ])->assertSessionHasErrors('username');

    $this->assertGuest();
});

test('admin can create, update, and delete users with store assignments', function () {
    $admin = User::factory()->admin()->create();
    $store = Store::create([
        'name' => 'Makati Branch',
        'code' => 'MKT-01',
        'address' => 'Makati City',
    ]);

    $this->actingAs($admin)->post('/users', [
        'name' => 'Ana Cashier',
        'username' => 'ana_cashier',
        'email' => 'ana@cyberwrath.tech',
        'role' => User::ROLE_CASHIER,
        'password' => 'secret123',
        'is_active' => true,
        'store_ids' => [$store->id],
    ])->assertRedirect('/users');

    $created = User::where('username', 'ana_cashier')->firstOrFail();
    expect($created->stores->pluck('id')->all())->toBe([$store->id]);

    $this->actingAs($admin)->put("/users/{$created->id}", [
        'name' => 'Ana Updated',
        'username' => 'ana_cashier',
        'email' => 'ana@cyberwrath.tech',
        'role' => User::ROLE_INVENTORY_STAFF,
        'is_active' => true,
        'store_ids' => [$store->id],
    ])->assertRedirect('/users');

    $this->assertDatabaseHas('users', [
        'id' => $created->id,
        'name' => 'Ana Updated',
        'role' => User::ROLE_INVENTORY_STAFF,
    ]);

    $this->actingAs($admin)->delete("/users/{$created->id}")->assertRedirect('/users');
    $this->assertDatabaseMissing('users', ['id' => $created->id]);
});

test('unknown routes render the inertia 404 page', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->get('/this-page-does-not-exist')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('Errors/NotFound'));
});
