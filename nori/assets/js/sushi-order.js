const products = {
    orbit: {title: 'Филадельфия', price: 590},
    rain: {title: 'Запечённая креветка', price: 540},
    sand: {title: 'Сет «Три вкуса»', price: 1290},
};
const promoEnds = new Date('2026-12-10T23:00:00+03:00');
const money = value => new Intl.NumberFormat('ru-RU', {style:'currency',currency:'RUB',maximumFractionDigits:0}).format(value);
const getCart = () => JSON.parse(localStorage.getItem('nori-cart') || '{}');
const saveCart = items => localStorage.setItem('nori-cart', JSON.stringify(items));
const total = items => Object.entries(items).reduce((sum,[id,qty]) => sum + products[id].price * qty,0);

if (document.getElementById('countDown')) countdownTimer(promoEnds);

const installNote = document.querySelector('.kino-install');
if (installNote) {
    installNote.hidden = localStorage.getItem('nori-install-hidden') === 'yes';
    const installButton = installNote.querySelector('[data-install]');
    installNote.addEventListener('closed.bs.alert', () => localStorage.setItem('nori-install-hidden','yes'));
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installButton.hidden = false;
        installButton.onclick = () => {
            installButton.hidden = true;
            event.prompt();
        };
    });
    window.addEventListener('appinstalled', () => {
        installNote.hidden = true;
        localStorage.setItem('nori-install-hidden','yes');
    });
}

const filters = document.querySelectorAll('[data-filter]');
filters.forEach(filter => filter.addEventListener('click', () => {
    filters.forEach(item => item.setAttribute('aria-pressed',String(item === filter)));
    document.querySelectorAll('[data-genre]').forEach(card => {
        card.hidden = filter.dataset.filter !== 'all' && card.dataset.genre !== filter.dataset.filter;
    });
}));

const productForm = document.querySelector('[data-order-item]');
productForm?.addEventListener('submit', event => {
    event.preventDefault();
    const id = productForm.dataset.product;
    const items = getCart();
    items[id] = (items[id] || 0) + Number(new FormData(productForm).get('quantity'));
    saveCart(items);
    location.href = 'cart.html';
});

const cart = document.querySelector('[data-cart]');
function renderCart() {
    const items = getCart();
    const list = cart.querySelector('[data-cart-list]');
    list.replaceChildren();
    Object.entries(items).forEach(([id,qty]) => {
        const row = document.createElement('article');
        row.className = 'cart-line';
        const title = document.createElement('h2');
        title.textContent = products[id].title;
        const price = document.createElement('strong');
        price.textContent = `${qty} порц. · ${money(products[id].price * qty)}`;
        const remove = document.createElement('button');
        remove.className = 'cart-line__remove';
        remove.type = 'button';
        remove.textContent = 'Удалить';
        remove.addEventListener('click', () => {
            const current = getCart();
            delete current[id];
            saveCart(current);
            renderCart();
        });
        row.append(title,price,remove);
        list.append(row);
    });
    const sum = total(items);
    cart.querySelector('[data-cart-total]').textContent = sum ? `Итого ${money(sum)}` : 'Корзина пока пуста.';
    cart.querySelector('[href="checkout.html"]').hidden = !sum;
}
if (cart) renderCart();

const checkout = document.querySelector('[data-checkout]');
if (checkout) {
    const sum = total(getCart());
    document.querySelector('[data-checkout-summary]').textContent = sum ? `Итого ${money(sum)}` : 'Добавьте блюда из меню.';
    checkout.hidden = !sum;
    checkout.addEventListener('submit', event => {
        event.preventDefault();
        const current = total(getCart());
        if (!current) {location.href = 'cart.html'; return;}
        const code = new FormData(checkout).get('promo').trim().toUpperCase();
        if (code && (code !== 'НОРИ10' || Date.now() > promoEnds.getTime())) {
            checkout.querySelector('[data-checkout-status]').textContent = 'Промокод недействителен.';
            return;
        }
        const amount = code ? Math.round(current * .90) : current;
        const number = 'НР-' + Date.now().toString(36).slice(-6).toUpperCase();
        sessionStorage.setItem('nori-order',JSON.stringify({number,amount}));
        saveCart({});
        location.href = 'receipt.html';
    });
}
const receipt = document.querySelector('[data-receipt]');
if (receipt) {
    const order = JSON.parse(sessionStorage.getItem('nori-order') || 'null');
    receipt.textContent = order ? `№ ${order.number} · Сумма заказа ${money(order.amount)}` : 'Здесь появится номер оформленного заказа.';
}

const feedback = document.querySelector('[data-feedback]');
feedback?.addEventListener('submit', event => {
    event.preventDefault();
    feedback.reset();
    feedback.querySelector('[data-feedback-status]').textContent = 'Форма заполнена. В учебной версии сообщение остаётся в браузере.';
});
