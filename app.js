(() => {
  const properties = window.HOUSE_X_PROPERTIES || [];
  const grid = document.getElementById("propertyGrid");
  const tabs = document.getElementById("filterTabs");
  const sort = document.getElementById("sortSelect");
  const modal = document.getElementById("propertyModal");
  const modalContent = document.getElementById("modalContent");
  let activeFilter = "all", maxPrice = Infinity, modalReturnFocus = null;
  const money = value => new Intl.NumberFormat("ru-RU").format(value) + " ₽";
  const area = value => Number.isInteger(value) ? value + " м²" : value.toLocaleString("ru-RU") + " м²";
  function revealDynamicCards() {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = grid.querySelectorAll(".property-card:not(.motion-ready)");
    if (!cards.length) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), {threshold:0.06});
    cards.forEach((card,index) => {
      card.classList.add("will-reveal","motion-ready");
      card.style.transitionDelay = (index % 3) * 65 + "ms";
      observer.observe(card);
    });
  }
  let renderTimer = 0;
  function render() {
    const paint = () => {
      let items = properties.filter(p => (activeFilter === "all" || p.type === activeFilter) && p.price <= maxPrice);
      if (sort.value === "cheap") items.sort((a,b) => a.price-b.price);
      if (sort.value === "expensive") items.sort((a,b) => b.price-a.price);
      grid.innerHTML = items.length ? items.map(p =>
        '<article class="property-card" data-id="' + p.id + '" tabindex="0" aria-label="Подробнее: ' + p.title + '">' +
        '<div class="property-image">' + (p.image ? '<img src="' + p.image + '" alt="' + p.title + '" loading="lazy">' : '<div class="property-image-placeholder" role="img" aria-label="Фотографии объекта скоро появятся"><span>КЛЮЧ-ХАУС</span><small>ФОТОГАЛЕРЕЯ ГОТОВИТСЯ</small></div>') + '<span class="property-tag">' + p.status + '</span><button class="property-fav" type="button" aria-label="Добавить в избранное" data-fav>♡</button></div>' +
        '<div class="property-info"><div class="property-meta"><span>' + p.type + '</span><span>КЛЮЧ-ХАУС / ' + String(p.id).padStart(3,"0") + '</span></div><h3 class="property-title">' + p.title + '</h3><div class="property-location">' + p.location + '</div><div class="property-specs"><span>' + area(p.area) + '</span>' + (p.rooms ? '<span>' + p.rooms + ' комнаты</span>' : '') + '<span>' + p.floor + '</span></div><div class="property-price-row"><b class="property-price">' + money(p.price) + '</b><span class="property-more">Подробнее <svg class="ui-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 12.5 12.5 3.5 M6 3.5h6.5V10" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div></div></article>'
      ).join("") : '<div class="empty-state">Подходящих объектов пока нет. Измените параметры поиска или обратитесь к нам за персональным подбором.</div>';
      const count = document.querySelector('#filterTabs [data-filter="all"] sup');
      if (count) count.textContent = String(properties.length).padStart(2,"0");
      grid.setAttribute("aria-busy","false");
      revealDynamicCards();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !grid.children.length) {
      window.clearTimeout(renderTimer);
      grid.classList.remove("is-updating");
      paint();
      return;
    }
    window.clearTimeout(renderTimer);
    grid.setAttribute("aria-busy","true");
    grid.classList.add("is-updating");
    renderTimer = window.setTimeout(() => {
      paint();
      window.requestAnimationFrame(() => grid.classList.remove("is-updating"));
    },90);
  }
  function openProperty(id) {
    const p = properties.find(item => item.id === Number(id)); if (!p) return;
    modalReturnFocus = document.activeElement;
    const galleryMarkup = p.images && p.images.length
      ? '<div class="property-gallery" data-gallery data-active="0"><div class="gallery-main"><img data-gallery-main src="' + p.images[0] + '" alt="' + p.title + ' — фото 1" role="button" tabindex="0" aria-label="Открыть фотографию на весь экран"><button class="gallery-arrow gallery-prev" type="button" data-gallery-prev aria-label="Предыдущее фото">‹</button><button class="gallery-arrow gallery-next" type="button" data-gallery-next aria-label="Следующее фото">›</button><span class="gallery-count" data-gallery-count>01 / ' + String(p.images.length).padStart(2,"0") + '</span></div><div class="gallery-thumbs">' + p.images.map((url,index) => '<button type="button" class="gallery-thumb' + (index===0?' active':'') + '" data-gallery-thumb="' + index + '" aria-label="Показать фото ' + (index+1) + '"><img src="' + url + '" alt="" loading="lazy"></button>').join("") + '</div>' + (p.images.findIndex(url => /plan\.(png|jpe?g|webp)$/i.test(url)) >= 0 ? '<div class="gallery-plan-row"><button class="gallery-plan-button" type="button" data-gallery-plan="' + p.images.findIndex(url => /plan\.(png|jpe?g|webp)$/i.test(url)) + '">ПЛАНИРОВКА</button></div>' : '') + '</div>'
      : (p.image ? '<div class="modal-hero"><img src="' + p.image + '" alt="' + p.title + '"></div>' : '<div class="modal-hero" style="min-height:180px;display:grid;place-items:center;background:linear-gradient(135deg,#18232b,#0b0e12);color:#38d9ff;letter-spacing:.18em;font-weight:800">КЛЮЧ-ХАУС</div>');
    modalContent.innerHTML = galleryMarkup + '<div class="modal-body"><div class="section-kicker"><span></span> ' + p.type.toUpperCase() + ' · ' + p.status.toUpperCase() + '</div><h2 id="modalTitle">' + p.title + '</h2><div class="property-location">' + p.location + '</div><div class="modal-facts"><span>' + area(p.area) + '</span>' + (p.rooms ? '<span>' + p.rooms + ' комнаты</span>' : '') + '<span>' + p.floor + '</span></div><div class="modal-price">' + money(p.price) + '</div>' + '<p>' + p.description + '</p><p><b>Особенности:</b> ' + p.features.join(" · ") + '</p>' + (p.details ? '<div class="property-details"><h3>Характеристики и описание</h3><ul>' + p.details.map(x => '<li>' + x + '</li>').join('') + '</ul></div>' : '') + '<div class="modal-actions"><a class="btn" href="#contacts" data-close>Запросить информацию <svg class="ui-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 12.5 12.5 3.5 M6 3.5h6.5V10" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg></a><a class="phone-action" href="tel:+79049627770">+7 (904) 962-77-70</a></div></div>';
    const objectField = document.querySelector("#contactForm [name=\"object\"]");
    if (objectField) objectField.value = p.title;
    modal.classList.add("open"); modal.setAttribute("aria-hidden","false"); document.body.classList.add("no-scroll");
    modal.setAttribute("aria-labelledby","modalTitle");
    const closeButton = modal.querySelector(".modal-close"); if (closeButton) closeButton.focus({preventScroll:true});
  }
  function closeModal() { modal.classList.remove("open"); modal.setAttribute("aria-hidden","true"); document.body.classList.remove("no-scroll"); if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus({preventScroll:true}); modalReturnFocus = null; }

  // Full-screen property photo viewer, synchronized with the existing gallery.
  const photoViewer = document.createElement("div");
  photoViewer.className = "photo-viewer";
  photoViewer.setAttribute("aria-hidden", "true");
  photoViewer.setAttribute("role", "dialog");
  photoViewer.setAttribute("aria-modal", "true");
  photoViewer.setAttribute("aria-label", "Просмотр фотографий объекта");
  photoViewer.setAttribute("tabindex", "-1");
  photoViewer.innerHTML = '<button class="photo-viewer-close" type="button" aria-label="Закрыть просмотр">×</button><button class="photo-viewer-arrow photo-viewer-prev" type="button" aria-label="Предыдущее фото">‹</button><img class="photo-viewer-image" alt=""><button class="photo-viewer-arrow photo-viewer-next" type="button" aria-label="Следующее фото">›</button><span class="photo-viewer-count" aria-live="polite"></span>';
  document.body.appendChild(photoViewer);
  let photoViewerGallery = null, photoViewerTouchX = 0, photoViewerTouchY = 0;
  let photoViewerTransition = null, photoViewerOrigin = null;
  function syncPhotoViewer(animate = false) {
    if (!photoViewerGallery) return;
    const thumbs = Array.from(photoViewerGallery.querySelectorAll("[data-gallery-thumb]"));
    const index = Number(photoViewerGallery.dataset.active || 0);
    const source = thumbs[index] && thumbs[index].querySelector("img");
    const main = photoViewerGallery.querySelector("[data-gallery-main]");
    const image = photoViewer.querySelector(".photo-viewer-image");
    const nextSrc = source ? source.src : main.src;
    if (image.src !== nextSrc) {
      image.src = nextSrc;
      if (animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && image.animate) {
        image.animate([{opacity:.45,transform:"scale(.985)"},{opacity:1,transform:"scale(1)"}],{duration:260,easing:"cubic-bezier(.2,.75,.25,1)"});
      }
    }
    image.alt = main.alt || ("Фотография объекта — " + (index + 1));
    photoViewer.querySelector(".photo-viewer-count").textContent = String(index + 1).padStart(2,"0") + " / " + String(thumbs.length).padStart(2,"0");
    photoViewer.querySelectorAll(".photo-viewer-arrow").forEach(button => button.hidden = thumbs.length < 2);
  }
  function clearPhotoViewerTransition() {
    if (photoViewerTransition) {
      photoViewerTransition.cancel();
      photoViewerTransition = null;
    }
    if (photoViewerOrigin) {
      photoViewerOrigin.remove();
      photoViewerOrigin = null;
    }
    const image = photoViewer.querySelector(".photo-viewer-image");
    if (image) image.style.opacity = "";
  }
  function openPhotoViewer(gallery) {
    photoViewerGallery = gallery;
    syncPhotoViewer();
    photoViewer.classList.add("is-open");
    photoViewer.setAttribute("aria-hidden","false");
    document.body.classList.add("photo-viewer-open");
    const closeButton = photoViewer.querySelector(".photo-viewer-close");
    const main = gallery.querySelector("[data-gallery-main]");
    const image = photoViewer.querySelector(".photo-viewer-image");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion && main && image.animate) {
      const from = main.getBoundingClientRect();
      const to = image.getBoundingClientRect();
      photoViewerOrigin = main.cloneNode(true);
      photoViewerOrigin.removeAttribute("role");
      photoViewerOrigin.removeAttribute("tabindex");
      photoViewerOrigin.className = "photo-viewer-origin";
      Object.assign(photoViewerOrigin.style,{position:"fixed",left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px",objectFit:"cover",zIndex:"3",pointerEvents:"none",margin:"0",borderRadius:"14px"});
      photoViewer.appendChild(photoViewerOrigin);
      image.style.opacity = "0";
      photoViewerTransition = photoViewerOrigin.animate([
        {left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px",borderRadius:"14px"},
        {left:to.left+"px",top:to.top+"px",width:to.width+"px",height:to.height+"px",borderRadius:"10px"}
      ],{duration:520,easing:"cubic-bezier(.22,.8,.2,1)",fill:"forwards"});
      photoViewerTransition.onfinish = () => {
        if (photoViewerOrigin) { photoViewerOrigin.remove(); photoViewerOrigin = null; }
        photoViewerTransition = null;
        if (photoViewerGallery) {
          image.style.opacity = "";
          image.animate([{opacity:0},{opacity:1}],{duration:180,easing:"ease-out"});
        }
      };
    }
    closeButton.focus({preventScroll:true});
  }
  function finishPhotoViewerClose(main) {
    if (photoViewerOrigin) { photoViewerOrigin.remove(); photoViewerOrigin = null; }
    photoViewerTransition = null;
    photoViewer.dataset.closing = "false";
    const image = photoViewer.querySelector(".photo-viewer-image");
    image.style.opacity = "";
    photoViewer.classList.remove("is-open");
    photoViewer.setAttribute("aria-hidden","true");
    document.body.classList.remove("photo-viewer-open");
    if (main) main.focus({preventScroll:true});
    photoViewerGallery = null;
  }
  function closePhotoViewer() {
    if (!photoViewer.classList.contains("is-open") || photoViewer.dataset.closing === "true") return;
    const main = photoViewerGallery && photoViewerGallery.querySelector("[data-gallery-main]");
    const image = photoViewer.querySelector(".photo-viewer-image");
    clearPhotoViewerTransition();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion && main && image.animate) {
      const from = image.getBoundingClientRect();
      const to = main.getBoundingClientRect();
      photoViewerOrigin = image.cloneNode(true);
      photoViewerOrigin.className = "photo-viewer-origin";
      Object.assign(photoViewerOrigin.style,{position:"fixed",left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px",objectFit:"contain",zIndex:"3",pointerEvents:"none",margin:"0",borderRadius:"10px"});
      photoViewer.appendChild(photoViewerOrigin);
      image.style.opacity = "0";
      photoViewer.dataset.closing = "true";
      photoViewerTransition = photoViewerOrigin.animate([
        {left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px",borderRadius:"10px"},
        {left:to.left+"px",top:to.top+"px",width:to.width+"px",height:to.height+"px",borderRadius:"14px"}
      ],{duration:440,easing:"cubic-bezier(.22,.8,.2,1)",fill:"forwards"});
      photoViewerTransition.onfinish = () => finishPhotoViewerClose(main);
    } else {
      finishPhotoViewerClose(main);
    }
  }
  function stepPhotoViewer(direction) {
    if (!photoViewerGallery) return;
    const thumbs = Array.from(photoViewerGallery.querySelectorAll("[data-gallery-thumb]"));
    if (thumbs.length < 2) return;
    const current = Number(photoViewerGallery.dataset.active || 0);
    thumbs[(current + direction + thumbs.length) % thumbs.length].click();
    syncPhotoViewer(true);
  }
  photoViewer.addEventListener("click", event => {
    if (event.target.closest(".photo-viewer-close")) closePhotoViewer();
    else if (event.target.closest(".photo-viewer-prev")) stepPhotoViewer(-1);
    else if (event.target.closest(".photo-viewer-next")) stepPhotoViewer(1);
    else if (event.target === photoViewer) closePhotoViewer();
  });
  photoViewer.addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closePhotoViewer(); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); stepPhotoViewer(-1); }
    else if (event.key === "ArrowRight") { event.preventDefault(); stepPhotoViewer(1); }
    else if (event.key === "Tab") {
      const items = Array.from(photoViewer.querySelectorAll("button:not([hidden])"));
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  photoViewer.addEventListener("touchstart", event => {
    photoViewerTouchX = event.changedTouches[0].clientX;
    photoViewerTouchY = event.changedTouches[0].clientY;
  }, {passive:true});
  photoViewer.addEventListener("touchend", event => {
    const deltaX = event.changedTouches[0].clientX - photoViewerTouchX;
    const deltaY = event.changedTouches[0].clientY - photoViewerTouchY;
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) stepPhotoViewer(deltaX < 0 ? 1 : -1);
  }, {passive:true});
  modalContent.addEventListener("click", e => {
    const gallery = e.target.closest("[data-gallery]");
    if (!gallery) return;
    const thumbs = Array.from(gallery.querySelectorAll("[data-gallery-thumb]"));
    if (!thumbs.length) return;
    let index = Number(gallery.dataset.active || 0);
    if (e.target.closest("[data-gallery-main]")) { openPhotoViewer(gallery); return; }
    const thumb = e.target.closest("[data-gallery-thumb]");
    if (thumb) index = Number(thumb.dataset.galleryThumb);
    else if (e.target.closest("[data-gallery-plan]")) index = Number(e.target.closest("[data-gallery-plan]").dataset.galleryPlan);
    else if (e.target.closest("[data-gallery-prev]")) index = (index - 1 + thumbs.length) % thumbs.length;
    else if (e.target.closest("[data-gallery-next]")) index = (index + 1) % thumbs.length;
    else return;
    gallery.dataset.active = String(index);
    const image = gallery.querySelector("[data-gallery-main]");
    image.classList.remove("gallery-image-change");
    image.src = thumbs[index].querySelector("img").src;
    image.alt = "Фотография объекта — " + (index + 1);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void image.offsetWidth;
      image.classList.add("gallery-image-change");
    }
    gallery.querySelector("[data-gallery-count]").textContent = String(index + 1).padStart(2,"0") + " / " + String(thumbs.length).padStart(2,"0");
    thumbs.forEach((item,i) => item.classList.toggle("active",i===index));
    thumbs[index].scrollIntoView({block:"nearest",inline:"nearest",behavior:"smooth"});
  });
  modalContent.addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-gallery-main]")) {
      event.preventDefault();
      const gallery = event.target.closest("[data-gallery]");
      if (gallery) openPhotoViewer(gallery);
    }
  });
  tabs.addEventListener("click", e => { const b=e.target.closest("button[data-filter]"); if(!b)return; activeFilter=b.dataset.filter; maxPrice=Infinity; document.getElementById("quickPrice").value="all"; tabs.querySelectorAll("button").forEach(x=>x.classList.toggle("active",x===b)); render(); });
  sort.addEventListener("change",render);
  grid.addEventListener("click",e=>{const f=e.target.closest("[data-fav]");if(f){e.stopPropagation();f.textContent=f.textContent==="♡"?"♥":"♡";f.classList.toggle("selected");return;}const c=e.target.closest("[data-id]");if(c)openProperty(c.dataset.id);});
  grid.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-id]")){e.preventDefault();openProperty(e.target.dataset.id);}});
  modal.addEventListener("click",e=>{if(e.target.matches("[data-close]")||e.target.classList.contains("modal-backdrop"))closeModal();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeModal();if(sidebar.classList.contains("open")){sidebar.classList.remove("open");menuToggle.setAttribute("aria-expanded","false");(window.innerWidth<=760?sidebar.querySelector(".brand"):menuToggle).focus({preventScroll:true});}}});
  document.getElementById("quickSearch").addEventListener("submit",e=>{e.preventDefault();activeFilter=document.getElementById("quickType").value;const v=document.getElementById("quickPrice").value;maxPrice=v==="all"?Infinity:Number(v);tabs.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.filter===activeFilter));render();document.getElementById("catalog").scrollIntoView({behavior:"smooth"});});
  const menuToggle=document.getElementById("menuToggle"), nav=document.getElementById("mainNav"), sidebar=nav.closest(".sidebar");

  const setSidebarOpen=opened=>{sidebar.classList.toggle("open",opened);menuToggle.setAttribute("aria-expanded",String(opened));};
  menuToggle.addEventListener("click",()=>setSidebarOpen(!sidebar.classList.contains("open")));
  sidebar.addEventListener("click",e=>{
    if(window.innerWidth>760)return;
    if(e.target.closest("#mainNav a"))return;
    if(e.target.closest(".brand"))e.preventDefault();
    setSidebarOpen(!sidebar.classList.contains("open"));
  });
  nav.addEventListener("click",e=>{const link=e.target.closest("a");if(link){sidebar.classList.remove("open");menuToggle.setAttribute("aria-expanded","false");nav.querySelectorAll("a").forEach(a=>a.classList.toggle("active",a===link));}});
  let sidebarScrollTimer=0;
  window.addEventListener("scroll",()=>{
    if(window.innerWidth<=760)return;
    sidebar.classList.add("is-scrolling");
    sidebar.classList.remove("is-expanded");
    window.clearTimeout(sidebarScrollTimer);
    sidebarScrollTimer=window.setTimeout(()=>sidebar.classList.remove("is-scrolling"),700);
  },{passive:true});
  if ("IntersectionObserver" in window) {
    const navLinks = Array.from(nav.querySelectorAll('a[href^="#"]'));
    const navTargets = navLinks.map(link => document.querySelector(link.getAttribute("href"))).filter(Boolean);
    const navObserver = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => b.intersectionRatio-a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach(link => link.classList.toggle("active",link.getAttribute("href") === "#" + visible.target.id));
    }, {rootMargin:"-22% 0px -64% 0px",threshold:[0,.1,.25,.5]});
    navTargets.forEach(target => navObserver.observe(target));
  }
  document.querySelector(".workspace").addEventListener("click",e=>{if(!sidebar.classList.contains("open")||e.target.closest("#menuToggle"))return;sidebar.classList.remove("open");menuToggle.setAttribute("aria-expanded","false");});
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    const formFeedback = document.getElementById("formFeedback");
    const formSubmit = contactForm.querySelector('button[type="submit"]');
    const originalSubmitMarkup = formSubmit ? formSubmit.innerHTML : "";
    contactForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      const data = new FormData(contactForm);
      const phone = String(data.get("phone") || "").replace(/\D/g, "");
      if (phone.length < 10 || phone.length > 15) {
        formFeedback.textContent = "Проверьте номер телефона — кажется, в нём не хватает цифр.";
        return;
      }
      const payload = {
        name: String(data.get("name") || "").trim(),
        phone: String(data.get("phone") || "").trim(),
        interest: String(data.get("interest") || "").trim(),
        comment: String(data.get("comment") || "").trim(),
        page: location.href + (data.get("object") ? " | Объект: " + String(data.get("object")) : ""),
        consent: data.get("personal_data_consent") === "on",
        website: String(data.get("website") || "")
      };
      if (formSubmit) {
        formSubmit.disabled = true;
        formSubmit.setAttribute("aria-busy", "true");
        formSubmit.textContent = "Отправляем…";
      }
      formFeedback.textContent = "Передаём заявку…";
      formFeedback.setAttribute("data-state", "pending");
      try {
        await fetch("https://script.google.com/macros/s/AKfycbyCQvf569rKgmf_RKU4ovOV-lss-Shx48nhkdCV_pqpynhHWP0r6JY7ytKCkfnocLdj/exec", {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });
        formFeedback.textContent = "Запрос отправлен. Мы свяжемся с вами по указанному телефону. Если вопрос срочный, позвоните нам: +7 (904) 962-77-70.";
        formFeedback.setAttribute("data-state", "success");
        contactForm.reset();
      } catch (error) {
        formFeedback.textContent = "Не удалось отправить заявку. Проверьте подключение к интернету или позвоните нам: +7 (904) 962-77-70.";
        formFeedback.setAttribute("data-state", "error");
      } finally {
        if (formSubmit) {
          formSubmit.disabled = false;
          formSubmit.removeAttribute("aria-busy");
          formSubmit.innerHTML = originalSubmitMarkup;
        }
      }
    });
  }

  // Subtle cursor light in the hero: makes the photographic X feel like a living interface.
  const hero = document.querySelector(".brand-hero");
  if (hero && window.matchMedia("(pointer:fine)").matches) {
    hero.addEventListener("pointermove", event => {
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", ((event.clientX - rect.left) / rect.width * 100) + "%");
      hero.style.setProperty("--my", ((event.clientY - rect.top) / rect.height * 100) + "%");
    });
  }
  // Route selected service cards into the contact form without interrupting navigation.
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-interest]");
    if (!trigger) return;
    const select = document.querySelector('#contactForm select[name="interest"]');
    if (!select) return;
    const option = Array.from(select.options).find(item => item.textContent.trim() === trigger.dataset.interest);
    if (option) select.value = option.value;
  });

  // Scroll choreography below is the single reveal system for static page sections.

  const journalArticles = [{"id":1,"category":"ВЫБОР","title":"На что смотреть, когда выбираешь дом","summary":"Участок, конструктив, коммуникации и повседневный маршрут — важнее красивого фасада.","image":"https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=76","lead":"Дом выбирают не только глазами. Чтобы новое место действительно стало удобным, важно оценить не одну картинку, а всю систему: сам дом, участок, инженерные решения и жизнь вокруг.","body":["Красивый фасад и уютная терраса легко производят впечатление на просмотре. Но решение о покупке лучше принимать после спокойной проверки того, что скрыто за внешним видом. Начните с конструкции: обратите внимание на состояние фундамента, стен, перекрытий, кровли, окон и мест возможного контакта с влагой. Любые сомнения по техническому состоянию стоит передать профильному специалисту.","Следующий пункт — участок. Оцените рельеф, отвод дождевой и талой воды, состояние подъезда, границы и фактическое использование территории. Важно понять, где проходят коммуникации и останется ли место для парковки, сада, хозяйственной зоны или будущей пристройки.","Отдельно проверьте инженерную инфраструктуру: электрическую мощность и состояние вводов, источник воды, канализацию, отопление, вентиляцию и качество связи. Попросите показать документы и доступные сведения о подключениях, а не ограничивайтесь устными обещаниями.","И наконец, проживите обычный день в воображении. Сколько времени займёт дорога до работы, школы и магазинов? Как чистят улицу зимой? Есть ли освещение и общественный транспорт? Полезно приехать в разное время суток и поговорить с соседями.","Хороший выбор складывается из нескольких совпадений: дом подходит по состоянию, участок — по задачам, а окружение — по привычному ритму жизни. Составьте список обязательных условий до просмотров: так сравнивать варианты будет проще и честнее."],"slug":"na-chto-smotret-pri-vybore-doma"},{"id":2,"category":"ИНТЕРЬЕР","title":"Квартира как отражение характера","summary":"Планировка, свет и сценарии повседневной жизни меняют ощущение пространства сильнее декора.","image":"https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=76","lead":"Интерьер начинается не с цвета стен. Он начинается с того, как вы просыпаетесь, работаете, отдыхаете, принимаете гостей и проводите время дома.","body":["При выборе квартиры легко увлечься отделкой: модные оттенки, эффектная кухня и красивые детали создают цельный образ. Но отделку можно изменить, а планировка и расположение окон останутся основой пространства. Поэтому сначала оцените маршруты внутри квартиры и связь между комнатами.","Подумайте о своих сценариях. Нужна ли отдельная рабочая зона? Часто ли приезжают гости? Важно ли отделить спальню от общей комнаты? Где будет храниться сезонная одежда, спортивный инвентарь и бытовые вещи? Ответы на эти вопросы помогают понять, какая планировка будет удобной именно в ежедневном использовании.","Свет — ещё один важный инструмент. Посмотрите, куда выходят окна, как меняется освещение в течение дня и не перекрывают ли его соседние здания. Обратите внимание на возможность проветривания и на то, где можно разместить рабочее место без постоянного контрового света.","Не забывайте о пропорциях. Большая площадь сама по себе не гарантирует комфорта: длинные коридоры и неудобные проходы могут съедать полезное пространство. Иногда более компактная квартира с понятной геометрией оказывается практичнее.","Выбирайте не интерьер с фотографии, а основу для своего. Когда планировка соответствует привычкам, мебель и декор становятся способом выразить характер, а не попыткой исправить неудобства."],"slug":"kvartira-kak-otrazhenie-haraktera"},{"id":3,"category":"ЗЕМЛЯ","title":"С чего начинается свой проект","summary":"Категория земли, подъезд, ограничения и коммуникации — первые пункты проверки перед покупкой.","image":"https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=76","lead":"Участок — это не просто площадь на карте. Его назначение, расположение и ограничения определяют, что именно можно будет на нём реализовать.","body":["Начните с документов и сведений об участке. Сверьте кадастровый номер, площадь, границы и вид разрешённого использования. Уточните категорию земель и убедитесь, что предполагаемый проект соответствует установленным правилам.","Затем изучите градостроительные ограничения. В зависимости от территории могут действовать зоны с особыми условиями использования, красные линии, охранные зоны сетей, ограничения по отступам и высоте строительства. Для конкретного участка важно запросить актуальные официальные сведения, а не полагаться на слова продавца.","Физические характеристики тоже имеют значение. Рельеф, тип грунта, уровень грунтовых вод, риск подтопления и особенности подъезда влияют на стоимость подготовки территории и будущего строительства. При необходимости до покупки закажите инженерные изыскания.","Отдельно разберитесь с коммуникациями. Наличие столба рядом не означает, что подключение электричества будет простым; газовая труба поблизости не гарантирует возможность подключения. Запрашивайте условия, точки подключения, сроки и расходы у соответствующих организаций.","Сформулируйте задачу до выбора: постоянное проживание, дача, строительство дома для семьи или инвестиционный проект. Один и тот же участок может быть удачным для одной цели и неудобным для другой. Чем точнее задача, тем проще оценить реальную ценность земли."],"slug":"s-chego-nachinaetsya-svoy-proekt"},{"id":4,"category":"ПОКУПКА","title":"Бюджет покупки недвижимости: что учесть кроме цены","summary":"Как рассчитать расходы на квартиру или дом в Кемерово: ипотека, оформление сделки, переезд, ремонт и запас на непредвиденные траты.","image":"https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?auto=format&fit=crop&w=800&q=76","lead":"Планируя купить квартиру или дом в Кемерово, важно смотреть не только на цену в объявлении. Полный бюджет покупки недвижимости включает первоначальный взнос, расходы на оформление сделки, переезд, обустройство и резерв на первые месяцы.","body":["Сначала определите сумму, которую вы можете направить на покупку без ущерба для повседневных расходов. Если рассматриваете ипотеку, рассчитайте не только первоначальный взнос, но и ежемесячный платёж. Оцените, насколько он будет комфортным при изменении доходов и появлении дополнительных семейных расходов. При выборе квартиры в Кемерово или загородного дома в Кузбассе полезно заранее установить верхнюю границу цены и не выходить за неё под влиянием эмоций после просмотра.","В бюджет стоит включить расходы, связанные с оформлением и сопровождением сделки с недвижимостью. Их размер зависит от способа покупки, условий банка, типа объекта и набора услуг специалистов. До внесения аванса уточните, какие платежи обязательны именно в вашей ситуации: банковские услуги, оценка, страхование, нотариальные действия, регистрация и юридическая проверка. Не используйте усреднённую сумму из чужого примера — запросите индивидуальный расчёт.","Отдельно посчитайте расходы после получения ключей. Для квартиры это могут быть мебель, бытовая техника, замена замков, подключение интернета, небольшое обновление отделки и коммунальные платежи. Для частного дома добавляются обслуживание отопления, водоснабжения, канализации, уборка территории и сезонные работы. Если объект требует ремонта, получите предварительную смету до покупки, а не после переезда.","Сравнивайте варианты не только по стоимости квадратного метра. Квартира с более высокой ценой может не требовать ремонта и дополнительных вложений, тогда как дешёвый объект иногда нуждается в серьёзном обновлении. При выборе дома учитывайте состояние кровли, фундамента, инженерных систем и участка. Составьте таблицу для двух-трёх объектов в Кемерово или пригороде: цена, оформление, ремонт, переезд и регулярное содержание.","Не направляйте все накопления на первоначальный взнос и оплату объекта. Финансовый резерв поможет справиться с непредвиденными расходами, задержкой переезда или необходимостью срочно устранить техническую проблему. Практичный бюджет покупки недвижимости — это не максимальная сумма, которую удаётся собрать, а сумма, после которой у семьи остаётся возможность спокойно жить. Перед принятием решения проверьте расчёты и сопоставьте их с реальными условиями сделки."],"slug":"byudzhet-pokupki-nedvizhimosti-kemerovo","seoTitle":"Покупка недвижимости в Кемерово: как рассчитать полный бюджет | КЛЮЧ-ХАУС","seoDescription":"Планируете купить квартиру или дом в Кемерово? Разбираем расходы на ипотеку, оформление сделки, переезд, ремонт и финансовый резерв.","headings":["Начните с комфортного бюджета","Учтите ипотеку и оформление сделки","Заложите расходы после покупки","Сравнивайте полную стоимость объектов","Оставьте финансовый резерв"]},{"id":5,"category":"СДЕЛКА","title":"Проверка документов перед покупкой недвижимости: что важно знать","summary":"Проверяем ЕГРН, право собственности, обременения, полномочия продавца и документы на квартиру, дом или земельный участок.","image":"https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=800&q=76","lead":"Перед покупкой квартиры, дома или земельного участка в Кемерово важно проверить не только состояние объекта, но и юридическую историю. Документы должны подтверждать право продавца, характеристики недвижимости и возможность безопасно провести сделку.","body":["Начните с идентификации объекта. Сверьте адрес, кадастровый номер, площадь и другие характеристики с актуальными сведениями Единого государственного реестра недвижимости (ЕГРН). Для квартиры проверьте, совпадают ли фактическая планировка и сведения документов. Для частного дома отдельно изучите документы на земельный участок: дом и земля могут иметь разные кадастровые номера и правовой статус. Если данные расходятся, выясните причину до передачи денег.","Попросите документы, на основании которых продавец получил недвижимость: договор купли-продажи, дарения, свидетельство о праве на наследство или другой документ. Важна не только текущая запись о собственнике, но и история переходов права. Частая смена владельцев, недавнее наследование, судебные споры или иные необычные обстоятельства требуют дополнительной проверки. Для объекта в Кемерово или любом другом городе региона проверка должна проводиться по конкретным документам, а не по универсальному шаблону.","Убедитесь, что продавец вправе распоряжаться объектом и лично участвует в сделке либо действует через надлежащего представителя. Если используется доверенность, проверьте её действительность и объём полномочий. В зависимости от семейного положения собственника и обстоятельств приобретения могут потребоваться согласие супруга, разрешение органов опеки или другие документы. Если собственников несколько, заранее согласуйте порядок участия каждого из них.","Проверьте зарегистрированные ограничения и обременения: ипотеку, арест, запрет регистрационных действий, аренду и права третьих лиц. Уточните, кто зарегистрирован в квартире и есть ли лица, которые могут сохранять право пользования после продажи. Для дома и участка дополнительно проверьте сервитуты, охранные зоны, ограничения использования земли и соответствие фактического использования разрешённому виду. Каждый найденный нюанс нужно оценить до подписания договора.","До сделки согласуйте не только цену, но и порядок расчётов, сроки освобождения объекта, передачу ключей и подачу документов на регистрацию перехода права. В договоре должны быть понятны существенные условия и ответственность сторон. Этот материал — ориентир для первичной проверки, а не юридическое заключение: перечень документов зависит от истории конкретного объекта. При сомнениях привлеките профильного юриста или специалиста по сопровождению сделок с недвижимостью."],"slug":"proverka-dokumentov-pered-pokupkoy-nedvizhimosti","seoTitle":"Проверка документов при покупке недвижимости в Кемерово | КЛЮЧ-ХАУС","seoDescription":"Что проверить перед покупкой квартиры, дома или участка в Кемерово: ЕГРН, собственник, обременения, перепланировка и документы продавца.","headings":["Сверьте объект и сведения ЕГРН","Изучите историю права собственности","Проверьте продавца и участников сделки","Найдите ограничения и права третьих лиц","Подготовьте порядок расчётов и передачи"]},{"id":6,"category":"РЕМОНТ","title":"Ремонт квартиры в Кемерово: как спланировать бюджет и этапы работ","summary":"План ремонта квартиры: техническое задание, смета, выбор подрядчика, очередность работ и контроль расходов.","image":"https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=76","lead":"Ремонт квартиры в Кемерово проще контролировать, если до начала работ определить результат, составить смету и согласовать последовательность этапов. Подготовка помогает сократить переделки, удержать расходы и избежать конфликтов с подрядчиками.","body":["Начните с описания того, какой должна стать квартира после ремонта. Определите, кто будет жить в помещении, какие комнаты нужны, сколько требуется мест хранения и где разместятся рабочие зоны. Разделите пожелания на обязательные и дополнительные: так будет проще принимать решения, если смета окажется выше запланированной. Для квартиры в новостройке и жилья на вторичном рынке объём подготовительных работ может заметно отличаться.","До закупки материалов согласуйте планировку, электрику, освещение, сантехнику, вентиляцию и расположение крупной бытовой техники. Эти решения связаны между собой: перенос розетки или изменение кухонного гарнитура может повлиять на несколько видов работ. Если планируется перепланировка, заранее выясните, какие изменения допустимы и требуется ли их согласование. Не начинайте демонтаж, пока не понятны технические ограничения и итоговая схема.","Смета на ремонт квартиры должна показывать не одну общую цифру, а перечень работ и материалов. Разделите демонтаж, черновую отделку, инженерные системы, чистовые покрытия, двери, сантехнику, освещение и мебель. Уточните, что входит в стоимость работ, кто закупает и доставляет материалы, как учитываются дополнительные задачи и в какие сроки подрядчик обязан сообщать об изменениях. Сравнивайте предложения по одинаковому объёму работ, а не только по итоговой цене.","При выборе ремонтной бригады или подрядчика попросите подробное описание этапов, сроки, примеры похожих работ и условия гарантии. Зафиксируйте договорённости письменно: стоимость, график платежей, порядок приёмки, ответственность за материалы и правила согласования дополнительных расходов. Для ремонта в Кемерово учитывайте не только цену услуг, но и логистику материалов, доступ на объект и правила проведения шумных работ в доме.","Обычно работы планируют последовательно: подготовка и демонтаж, монтаж инженерных систем, черновая отделка, выравнивание поверхностей, чистовые покрытия, установка дверей, сантехники, света и мебели. Точный порядок зависит от проекта, поэтому график должен быть согласован с исполнителями. Принимайте каждый важный этап до того, как его закроют следующими работами, фиксируйте замечания и изменения. Заложите резерв времени и денег: скрытые дефекты и изменение цен на материалы могут повлиять на первоначальный план."],"slug":"remont-kvartiry-kemerovo-plan-smeta","seoTitle":"Ремонт квартиры в Кемерово: планирование, смета и этапы | КЛЮЧ-ХАУС","seoDescription":"Как спланировать ремонт квартиры в Кемерово: техническое задание, дизайн и планировка, смета, выбор подрядчика, последовательность работ и резерв.","headings":["Определите задачу и объём ремонта","Согласуйте планировку и инженерные решения","Составьте подробную смету","Выбирайте подрядчика по составу работ","Контролируйте этапы и резерв"]},{"id":7,"category":"ПРОДАЖА","title":"Как подготовить квартиру или дом к продаже в Кемерово","summary":"Как подготовить квартиру или дом к продаже: оценить цену, привести объект в порядок, собрать документы и организовать показы.","image":"https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=76","lead":"Чтобы продать квартиру или дом в Кемерово на понятных условиях, важно подготовить не только само помещение, но и документы, цену и презентацию объекта. Покупатель должен получить точную информацию и увидеть реальные преимущества недвижимости.","body":["Первый шаг — объективно оценить состояние и особенности недвижимости. Сравните похожие предложения в том же районе Кемерово, учитывая площадь, этаж, планировку, состояние дома, инфраструктуру и транспортную доступность. Цена в объявлении не всегда равна цене состоявшейся сделки, поэтому не стоит ориентироваться только на самые дорогие предложения. Реалистичная стартовая стоимость помогает привлечь заинтересованных покупателей и избежать долгого ожидания.","Перед продажей устраните мелкие неисправности: протечки, неработающие выключатели, сломанные ручки, перекосы дверей и другие заметные недостатки. Проведите уборку, освободите поверхности от лишних вещей, обеспечьте доступ дневному свету и проветрите комнаты. Дорогой ремонт перед продажей нужен не всегда: решение о вложениях стоит принимать после оценки состояния и понимания, насколько они могут повлиять на восприятие объекта и его цену.","Соберите документы до публикации объявления. Проверьте сведения о собственниках, характеристики объекта, выписку ЕГРН, основание возникновения права и наличие ограничений. Если речь идёт о частном доме, подготовьте документы не только на здание, но и на земельный участок. Если в квартире проводилась перепланировка, выясните, отражена ли она в документах и какие вопросы могут возникнуть у покупателя или банка.","Подготовьте фотографии, которые честно показывают комнаты, планировку, состояние и важные особенности. В объявлении укажите точную площадь, этаж, тип дома, состояние ремонта, состав помещений и известные ограничения. Для загородной недвижимости добавьте сведения об участке, подъезде и коммуникациях, если они подтверждены документами. Не скрывайте существенные недостатки: расхождение между рекламой и реальным состоянием часто приводит к потере доверия на просмотре.","Продумайте, как будут проходить показы и кто отвечает на вопросы о доме, соседях, коммунальных расходах, документах и сроках освобождения. Заранее определите приемлемые условия расчёта и передачи ключей. Если вы хотите продать недвижимость в Кемерово без лишней суеты, полезно заранее составить план действий: оценка, подготовка, размещение объявления, показы, проверка покупателя и сопровождение сделки. Профессиональная помощь особенно полезна, если у объекта несколько собственников или нестандартная юридическая история."],"slug":"podgotovka-kvartiry-doma-k-prodazhe-kemerovo","seoTitle":"Как продать квартиру или дом в Кемерово: подготовка объекта | КЛЮЧ-ХАУС","seoDescription":"Подготовка недвижимости к продаже в Кемерово: оценка цены, документы, предпродажная подготовка, фотографии, показы и переговоры с покупателями.","headings":["Оцените объект и рыночную цену","Подготовьте квартиру или дом к показам","Проверьте документы заранее","Сделайте честную презентацию объекта","Подготовьтесь к вопросам и переговорам"]},{"id":8,"category":"ОБРАЗ ЖИЗНИ","title":"Как выбрать район для покупки квартиры в Кемерово","summary":"Как выбрать район Кемерово для жизни: транспорт, школы, магазины, медицина, шум, парковка и сезонные особенности.","image":"https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=800&q=76","lead":"Выбирая квартиру в Кемерово, оценивайте не только метраж и состояние дома, но и район. Транспорт, школы, магазины, медицинские учреждения, шум и повседневные маршруты влияют на комфорт не меньше планировки.","body":["Составьте список мест, куда вы регулярно ездите: работа, школа, детский сад, магазины, поликлиника, спорт и места отдыха. Оцените время в пути в часы пик, а не только расстояние на карте. Для одного человека важнее быстрый выезд на работу, для семьи с детьми — безопасный путь до школы и доступность секций. Когда выбираете квартиру в Кемерово, сравнивайте районы по собственному расписанию, а не по абстрактному рейтингу.","Проверьте инфраструктуру лично. Посмотрите, где находятся остановки, продуктовые магазины, аптеки, медицинские учреждения и детские площадки. Важно не только наличие объектов поблизости, но и удобство маршрута: есть ли тротуары, освещение, пешеходные переходы и безопасные места для прогулок. Если нужные сервисы находятся через загруженную дорогу или далеко от дома, фактическая доступность может оказаться ниже, чем кажется по карте.","Оцените транспортную ситуацию, уровень шума и парковку. Приезжайте к дому утром и вечером, посмотрите на загруженность улиц, движение общественного транспорта и наличие свободных мест для автомобиля. Обратите внимание на расположение окон относительно магистралей, дворовых проездов и коммерческих помещений. В многоквартирном доме также полезно оценить состояние подъезда, лифта, двора и общих пространств.","Посетите понравившуюся локацию в разные дни и часы. Днём двор может казаться тихим, а вечером — становиться загруженным автомобилями. В выходные меняется активность магазинов и общественных пространств. Для Кемерово полезно учитывать и сезонность: зимой проверьте уборку снега, состояние тротуаров, освещение и доступность остановок. Если рассматриваете загородный дом или участок в Кузбассе, отдельно оцените дорогу в непогоду и время поездки до города.","Сравнивайте квартиры с учётом полной картины: стоимости, состояния дома, планировки, инфраструктуры и ежедневных расходов времени. Иногда объект с немного большей ценой оказывается удобнее благодаря коротким маршрутам и развитому окружению. Составьте собственный чек-лист и оцените каждый вариант по одинаковым критериям. Так решение о покупке квартиры в Кемерово будет опираться не только на первое впечатление, но и на то, насколько район подходит вашему образу жизни."],"slug":"kak-vybrat-rayon-kvartiru-kemerovo","seoTitle":"Как выбрать район Кемерово для покупки квартиры: чек-лист | КЛЮЧ-ХАУС","seoDescription":"Выбираете квартиру в Кемерово? Сравните районы по транспорту, школам, магазинам, экологии, шуму, парковке и ежедневным маршрутам.","headings":["Начните с маршрутов вашей семьи","Проверьте инфраструктуру на месте","Оцените шум, транспорт и парковку","Посмотрите район в разное время","Сравнивайте не только цену квартиры"]}];
  const journalTrack = document.getElementById("journalTrack");
  const journalModal = document.getElementById("propertyModal");
  const journalPrev = document.getElementById("journalPrev");
  const journalNext = document.getElementById("journalNext");
  const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  function renderJournal() {
    if (!journalTrack) return;
    journalTrack.innerHTML = journalArticles.map(article =>
      '<a class="journal-card" href="' + (article.slug ? 'articles/' + article.slug + '.html' : '#journal') + '" data-article="' + article.id + '" aria-label="Открыть статью: ' + escapeHtml(article.title) + '">' +
      '<div class="journal-photo"><img src="' + article.image + '" alt="" loading="lazy" decoding="async"></div>' +
      '<div class="journal-caption"><span>' + String(article.id).padStart(2,"0") + ' / ' + escapeHtml(article.category) + '</span><h3>' + escapeHtml(article.title) + '</h3><p>' + escapeHtml(article.summary) + '</p>' +
      '<span class="journal-read">Читать статью <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 12.5 12.5 3.5 M6 3.5h6.5V10"/></svg></span></div></a>'
    ).join("");
    const count = document.getElementById("journalCount");
    if (count) { count.dataset.countTarget = String(journalArticles.length); count.textContent = String(journalArticles.length).padStart(2,"0") + " МАТЕРИАЛОВ"; }
    updateJournalControls();
  }
  function updateJournalControls() {
    if (!journalTrack) return;
    const end = journalTrack.scrollWidth - journalTrack.clientWidth;
    if (journalPrev) journalPrev.disabled = journalTrack.scrollLeft <= 4;
    if (journalNext) journalNext.disabled = journalTrack.scrollLeft >= end - 4;
  }
  function openArticle(id) {
    const article = journalArticles.find(item => item.id === Number(id));
    if (!article) return;
    modalReturnFocus = document.activeElement;
    modalContent.innerHTML =
      '<div class="journal-modal-cover" style="background-image:url(&quot;' + article.image + '&quot;)"><span>' + String(article.id).padStart(2,"0") + ' / ' + escapeHtml(article.category) + '</span></div>' +
      '<div class="journal-modal-body"><div class="journal-meta">ЖУРНАЛ ПРОСТРАНСТВА / КЛЮЧ-ХАУС</div><h2 id="modalTitle">' + escapeHtml(article.title) + '</h2><p class="journal-lead">' + escapeHtml(article.lead) + '</p>' +
      '<div class="journal-article-text">' + article.body.map(p => '<p>' + escapeHtml(p) + '</p>').join("") + '</div>' +
      '<div class="journal-article-note">Материал носит информационный характер. Решения по конкретному объекту принимайте после проверки документов и обстоятельств вашей ситуации.</div></div>';
    journalModal.classList.add("open");
    journalModal.setAttribute("aria-hidden","false");
    document.body.classList.add("no-scroll");
    const closeButton = journalModal.querySelector(".modal-close"); if (closeButton) closeButton.focus({preventScroll:true});
  }
  if (journalTrack) {
    journalTrack.addEventListener("click", event => {
      const card = event.target.closest("[data-article]");
      if (card) { event.preventDefault(); openArticle(card.dataset.article); }
    });
    journalTrack.addEventListener("keydown", event => {
      if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-article]")) {
        event.preventDefault();
        openArticle(event.target.dataset.article);
      }
    });
    journalTrack.addEventListener("scroll", updateJournalControls, {passive:true});
    if (journalPrev) journalPrev.addEventListener("click", () => journalTrack.scrollBy({left:-journalTrack.clientWidth * .82,behavior:"smooth"}));
    if (journalNext) journalNext.addEventListener("click", () => journalTrack.scrollBy({left:journalTrack.clientWidth * .82,behavior:"smooth"}));
    window.addEventListener("resize", updateJournalControls);
    renderJournal();
    // The homepage carousel is intentionally curated; the total comes from the full journal archive.
    const syncJournalArchiveCount = async () => {
      const count = document.getElementById("journalCount");
      if (!count) return;
      try {
        const response = await fetch("journal/", {cache:"default"});
        if (!response.ok) throw new Error("Journal archive request failed");
        const markup = await response.text();
        const archive = new DOMParser().parseFromString(markup, "text/html");
        const total = archive.querySelectorAll(".archive-grid > .archive-card").length;
        if (!total) throw new Error("No archive articles found");
        count.dataset.countTarget = String(total);
        if (count.dataset.countAnimated === "true") {
          count.textContent = String(total).padStart(2,"0") + " МАТЕРИАЛОВ";
        } else {
          count.textContent = "… МАТЕРИАЛОВ";
        }
      } catch (error) {
        // Keep the curated carousel count as a graceful fallback if the archive is unavailable.
      }
    };
    syncJournalArchiveCount();
  }


  // Scroll choreography: headings first, then content blocks arriving from right to left.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduceMotion) {
    const headingTargets = document.querySelectorAll(
      ".catalog-section .section-top,.service-intro-heading,.process-head,.journal-top,.contact-copy,.about-message,.quick-title,.manifesto-copy"
    );
    headingTargets.forEach(el => el.classList.add("scroll-heading-reveal"));

    // Whole visual panels arrive first; their headings and inner cards follow.
    const blockTargets = document.querySelectorAll(".manifesto-band,.quick-panel,.catalog-section,.service-row,.process-section,.journal-section,.about-strip,.contact-panel");
    blockTargets.forEach(el => el.classList.add("scroll-block-reveal"));

    const groupSelectors = [
      ".manifesto-band .manifesto-aside",
      ".quick-search > label,.quick-search > button",
      ".catalog-controls",
      ".property-grid > .property-card",
      ".service-row > .service-tile",
      ".process-steps > article",
      ".journal-track > .journal-card",
      ".contact-form"
    ];
    const grouped = new Map();
    groupSelectors.forEach(selector => document.querySelectorAll(selector).forEach(el => {
      const parent = el.parentElement;
      if (!grouped.has(parent)) grouped.set(parent, []);
      grouped.get(parent).push(el);
    }));

    grouped.forEach(items => {
      const ordered = items.slice().sort((a,b) => {
        if (a === b) return 0;
        return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
      ordered.forEach((el,index) => {
        el.classList.add("scroll-item-reveal");
        el.style.setProperty("--reveal-delay", (220 + (ordered.length - index - 1) * 65) + "ms");
      });
    });

    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add("scroll-revealed");
      revealObserver.unobserve(el);
    }), {threshold:0.12, rootMargin:"0px 0px -5% 0px"});

    blockTargets.forEach(el => revealObserver.observe(el));
    headingTargets.forEach(el => revealObserver.observe(el));
    grouped.forEach(items => items.forEach(el => revealObserver.observe(el)));
    
    const counter = document.getElementById("journalCount");
    if (counter && !counter.dataset.countAnimated) {
      const counterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        counterObserver.unobserve(counter);
        counter.dataset.countAnimated = "true";
        const target = Number(counter.dataset.countTarget || (counter.textContent.match(/\d+/)||[0])[0]);
        const suffix = " МАТЕРИАЛОВ";
        const duration = 850, startTime = performance.now();
        const tick = now => {
          const progress = Math.min(1,(now-startTime)/duration);
          const eased = 1-Math.pow(1-progress,3);
          counter.textContent = String(Math.round(target*eased)).padStart(2,"0") + suffix;
          if (progress<1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }), {threshold:0.6});
      counterObserver.observe(counter);
    }
  }

  // Press feedback works for mouse, keyboard and touch without hijacking links.
  const tactileSelector = ".property-card,.universe-card,.service-tile,.journal-card,.btn,.search-submit,.manifesto-cta,.gallery-plan-button,.neon-button";
  document.addEventListener("pointerdown",event=>{
    const target=event.target.closest(tactileSelector);
    if(target) target.classList.add("is-pressed");
  },{passive:true});
  ["pointerup","pointercancel","pointerout"].forEach(type=>document.addEventListener(type,event=>{
    const target=event.target.closest(tactileSelector);
    if(target && (type!=="pointerout" || !target.contains(event.relatedTarget))) target.classList.remove("is-pressed");
  },{passive:true}));

  // Back-to-top control appears after the visitor passes 25% of the page.
  const backToTop = document.getElementById("backToTop");
  if (backToTop) {
    const updateBackToTop = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      backToTop.classList.toggle("is-visible", window.scrollY > scrollableHeight * 0.25);
    };
    window.addEventListener("scroll", updateBackToTop, {passive:true});
    window.addEventListener("resize", updateBackToTop);
    backToTop.addEventListener("click", () => window.scrollTo({top:0, behavior:"smooth"}));
    updateBackToTop();
  }

  render();

  // A restrained reading-progress line follows the page without affecting layout.
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden","true");
  progress.innerHTML = "<span></span>";
  document.body.prepend(progress);
  const progressFill = progress.firstElementChild;
  let progressFrame = 0;
  const updateProgress = () => {
    if (progressFrame) return;
    progressFrame = window.requestAnimationFrame(() => {
      progressFrame = 0;
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      const amount = distance > 0 ? Math.max(0,Math.min(1,window.scrollY / distance)) : 0;
      progressFill.style.transform = "scaleX(" + amount.toFixed(4) + ")";
    });
  };
  window.addEventListener("scroll",updateProgress,{passive:true});
  window.addEventListener("resize",updateProgress);
  updateProgress();

  // Give editorial cards the same entrance treatment as the rest of the page.
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const cards = document.querySelectorAll(".journal-card:not(.motion-ready):not(.scroll-item-reveal)");
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), {threshold:0.06});
    cards.forEach((card,index) => {
      card.classList.add("will-reveal","motion-ready");
      card.style.transitionDelay = (index % 4) * 65 + "ms";
      observer.observe(card);
    });
  }


  // The two upper green windows are the companion's actual animated eyes.
  const keyArtwork = document.querySelector(".brand-lockup-final .hero-key-watermark");
  const keyFace = document.querySelector(".brand-lockup-final .hero-key-face");
  if (keyArtwork && keyFace) {
    const placeKeyFace = () => {
      const imageRect = keyArtwork.getBoundingClientRect();
      const hostRect = keyFace.parentElement.getBoundingClientRect();
      keyFace.style.left = (imageRect.left - hostRect.left) + "px";
      keyFace.style.top = (imageRect.top - hostRect.top) + "px";
      keyFace.style.width = imageRect.width + "px";
      keyFace.style.height = imageRect.height + "px";
    };
    if (keyArtwork.complete) placeKeyFace();
    else keyArtwork.addEventListener("load", placeKeyFace, {once:true});
    window.addEventListener("resize", placeKeyFace, {passive:true});

    const eyes = Array.from(keyFace.querySelectorAll(".hero-key-eye"));
    const desktopPointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let glanceTimer = 0, blinkTimer = 0, pointerFrame = 0;
    let pointerX = window.innerWidth * .5, pointerY = window.innerHeight * .5;
    let glanceX = 0, glanceY = 0;

    const setGaze = (x, y) => {
      eyes.forEach(eye => {
        eye.style.setProperty("--eye-x", x.toFixed(2) + "px");
        eye.style.setProperty("--eye-y", y.toFixed(2) + "px");
      });
    };
    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

    if (desktopPointer.matches && !reducedMotion.matches) {
      window.addEventListener("pointermove", event => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (pointerFrame) return;
        pointerFrame = window.requestAnimationFrame(() => {
          pointerFrame = 0;
          const rect = keyFace.getBoundingClientRect();
          const centerX = rect.left + rect.width * .3283;
          const centerY = rect.top + rect.height * .5163;
          glanceX = clamp((pointerX - centerX) / Math.max(1, rect.width) * 18, 5);
          glanceY = clamp((pointerY - centerY) / Math.max(1, rect.height) * 14, 4);
          setGaze(glanceX, glanceY);
        });
      }, {passive:true});
    } else if (!reducedMotion.matches) {
      const idleGlances = [[0,0],[-2,0],[2,0],[0,-1],[0,1],[0,0]];
      const makeIdleGlance = () => {
        const next = idleGlances[Math.floor(Math.random() * idleGlances.length)];
        setGaze(next[0], next[1]);
        glanceTimer = window.setTimeout(makeIdleGlance, 1800 + Math.random() * 2600);
      };
      makeIdleGlance();
    }

    if (!reducedMotion.matches) {
      const scheduleBlink = () => {
        blinkTimer = window.setTimeout(() => {
          if (!document.hidden) {
            keyFace.classList.add("is-blinking");
            window.setTimeout(() => keyFace.classList.remove("is-blinking"), 260);
            if (Math.random() < .18) {
              window.setTimeout(() => {
                if (!document.hidden) {
                  keyFace.classList.add("is-blinking");
                  window.setTimeout(() => keyFace.classList.remove("is-blinking"), 240);
                }
              }, 330);
            }
          }
          scheduleBlink();
        }, 2200 + Math.random() * 3200);
      };
      scheduleBlink();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          window.clearTimeout(blinkTimer);
          window.clearTimeout(glanceTimer);
          keyFace.classList.remove("is-blinking");
        } else {
          scheduleBlink();
        }
      });
    }
  }
})();