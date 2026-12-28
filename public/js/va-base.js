(function(){
      /* === Scroll fade-in (thuần IntersectionObserver — KHÔNG gọi getBoundingClientRect gây forced reflow hay phá content-visibility:auto) === */
      if('IntersectionObserver' in window){
        var targets = document.querySelectorAll('section, .gi-faq-item, .news-card, .topic-card, .link-card, .facility-card, .why-card, .content-card');
        if(targets.length){
          var revealObs = new IntersectionObserver(function(entries){
            for(var j = 0; j < entries.length; j++){
              if(entries[j].isIntersecting){
                entries[j].target.classList.add('revealed');
                revealObs.unobserve(entries[j].target);
              }
            }
          }, { threshold: 0.01, rootMargin: '0px 0px -24px 0px' });
          var initObs = new IntersectionObserver(function(entries){
            for(var i = 0; i < entries.length; i++){
              var e = entries[i];
              initObs.unobserve(e.target);
              if(!e.isIntersecting && e.boundingClientRect.top > 0){
                e.target.classList.add('reveal');
                revealObs.observe(e.target);
              }
            }
          });
          for(var k = 0; k < targets.length; k++){
            var el = targets[k];
            if(k === 0 || el.matches('.wp-hero, .gi-hero, .aio-answer, .v2-hero')) continue;
            /* Bỏ qua các thẻ con nằm bên trong section của .page-flow để không buộc trình duyệt layout cây con đang content-visibility:auto */
            if(el.closest('.page-flow') && !(el.parentElement && el.parentElement.classList.contains('page-flow'))) continue;
            initObs.observe(el);
          }
        }
      }

      /* === FAQ smooth toggle === */
      document.querySelectorAll('details.gi-faq-item, details.faq-item').forEach(function(d){
        var summary = d.querySelector('summary');
        var content = d.querySelector('.gi-faq-answer, .faq-answer');
        if(!summary || !content) return;
        summary.addEventListener('click', function(e){
          e.preventDefault();
          if(d.open){
            content.style.maxHeight = content.scrollHeight + 'px';
            requestAnimationFrame(function(){ content.style.maxHeight = '0'; });
            content.addEventListener('transitionend', function handler(){ d.open = false; content.removeEventListener('transitionend', handler); }, {once:true});
          } else {
            d.open = true;
            content.style.maxHeight = '0';
            requestAnimationFrame(function(){ content.style.maxHeight = content.scrollHeight + 'px'; });
            content.addEventListener('transitionend', function handler(){ content.style.maxHeight = 'none'; content.removeEventListener('transitionend', handler); }, {once:true});
          }
        });
      });

      /* === Web Vitals tracking → GTM === */
      if('PerformanceObserver' in window){
        try{
          /* Tên phần tử để biết chỗ nào chậm: thẻ#id hoặc thẻ.lớp-đầu. Không đọc chữ hay giá trị khách nhập. */
          var ta = function(el){
            if(!el || !el.tagName) return '';
            var duoi = el.id ? '#' + el.id : (el.classList && el.classList[0] ? '.' + el.classList[0] : '');
            return (el.tagName.toLowerCase() + duoi).slice(0, 60);
          };
          /* LCP: chỉ giữ mục cuối, gửi một lần khi khách rời trang lần đầu. Trang mở sẵn ở thẻ ẩn thì số không có nghĩa nên bỏ;
             trang trình duyệt dựng sẵn (prerender) cũng đang ẩn nhưng vẫn đo, tính từ lúc khách mở. */
          var lcp = null, lcpObs = null;
          if(document.prerendering || document.visibilityState !== 'hidden'){
            lcpObs = new PerformanceObserver(function(l){ var ds = l.getEntries(); if(ds.length) lcp = ds[ds.length - 1]; });
            lcpObs.observe({type:'largest-contentful-paint',buffered:true});
          }
          /* dataLayer của GTM nhớ khoá cũ: FID và CLS phải xoá khoá của LCP, INP kẻo mang theo. */
          var rong = {metric_rating:'', debug_target:'', debug_url:'', event_type:'', input_delay:'', processing:'', presentation:''};
          new PerformanceObserver(function(l){l.getEntries().forEach(function(e){
            if(window.dataLayer) window.dataLayer.push(Object.assign({event:'web_vital',metric_name:'FID',metric_value:Math.round(e.processingStart-e.startTime)}, rong));
          })}).observe({type:'first-input',buffered:true});
          new PerformanceObserver(function(l){l.getEntries().forEach(function(e){
            if(!e.hadRecentInput&&window.dataLayer) window.dataLayer.push(Object.assign({event:'web_vital',metric_name:'CLS',metric_value:Math.round(e.value*1000)}, rong));
          })}).observe({type:'layout-shift',buffered:true});
          var maxInp = 0, inp = {};
          new PerformanceObserver(function(l){l.getEntries().forEach(function(e){
            if(e.interactionId && e.duration > maxInp){
              maxInp = e.duration;
              /* Ghi ngay lúc bắt được: tới lúc gửi thì phần tử có thể đã biến khỏi trang. */
              inp = {event_type:e.name, debug_target:ta(e.target), input_delay:Math.round(e.processingStart-e.startTime), processing:Math.round(e.processingEnd-e.processingStart), presentation:Math.max(0, Math.round(e.startTime+e.duration-e.processingEnd))};
            }
          })}).observe({type:'event',durationThreshold:40,buffered:true});
          document.addEventListener('visibilitychange', function(){
            if(document.visibilityState !== 'hidden' || !window.dataLayer) return;
            if(lcpObs){
              /* Mục đã ghi nhưng chưa kịp báo cho observer: lấy ra trước khi ngắt, kẻo mất. */
              var cho = lcpObs.takeRecords ? lcpObs.takeRecords() : [];
              if(cho.length) lcp = cho[cho.length - 1];
              lcpObs.disconnect(); lcpObs = null;
              if(lcp){
                var nav = performance.getEntriesByType('navigation')[0];
                var ms = Math.round(Math.max(0, lcp.startTime - ((nav && nav.activationStart) || 0)));
                /* Ảnh đầu trang nhúng thẳng (data:) thì địa chỉ là cả chuỗi mã hoá của ảnh: bỏ trống. */
                var u = lcp.url || '';
                window.dataLayer.push({event:'web_vital',metric_name:'LCP',metric_value:ms,metric_rating:ms<=2500?'good':ms<=4000?'needs-improvement':'poor',debug_target:ta(lcp.element),debug_url:u.indexOf('data:') === 0 ? '' : u.split('?')[0].slice(0, 200)});
              }
            }
            if(maxInp > 0){
              /* debug_url rỗng: dataLayer của GTM nhớ khoá cũ, không xoá thì INP mang theo ảnh của LCP. */
              window.dataLayer.push(Object.assign({event:'web_vital',metric_name:'INP',metric_value:Math.round(maxInp),metric_rating:maxInp<=200?'good':maxInp<=500?'needs-improvement':'poor',debug_url:''}, inp));
              maxInp = 0;
            }
          });
        }catch(e){}
      }

      /* === Exit intent popup — chỉ kích hoạt khi khách định rời trang, không ưu tiên hiển thị === */
      var ep = document.getElementById('exitPopup');
      if(ep){
        var popupAutoClose = parseInt(ep.getAttribute('data-auto-close')) || 15;
        // Suppress if already submitted form OR dismissed in this session
        var alreadySubmitted = localStorage.getItem('lead_submitted');
        if(!alreadySubmitted && !sessionStorage.getItem('exit_shown')){
          var shown=false;
          var closeTimer=null;
          // Yêu cầu khách đã ở trên trang tối thiểu 120s (2 phút) trước khi popup có thể hiện
          var pageLoadTime = Date.now();
          var MIN_TIME_ON_PAGE = 120000;
          function showPopup(){
            if(shown) return;
            if(Date.now() - pageLoadTime < MIN_TIME_ON_PAGE) return;
            shown=true; ep.classList.add('is-open'); ep.setAttribute('aria-hidden','false');
            sessionStorage.setItem('exit_shown','1');
            if(popupAutoClose > 0){
              closeTimer = setTimeout(function(){ ep.classList.remove('is-open'); }, popupAutoClose * 1000);
            }
          }
          function closePopup(){ ep.classList.remove('is-open'); if(closeTimer) clearTimeout(closeTimer); }
          // Desktop exit intent: chuột rời viewport qua cạnh trên
          document.addEventListener('mouseout',function(e){
            if(!shown && e.clientY < 5 && !e.relatedTarget) showPopup();
          });
          // Mobile exit intent: khách chuyển tab/ứng dụng khác hoặc bấm nút back
          document.addEventListener('visibilitychange', function(){
            if(!shown && document.visibilityState === 'hidden') showPopup();
          });
          document.getElementById('exitPopupClose').addEventListener('click', closePopup);
          ep.querySelector('.exit-popup__overlay').addEventListener('click', closePopup);

          /* Form trong popup nay là LeadFormTwoStepEmailFirst (bước 1 email → bước 2 tên +
             SĐT), tự lo validate / gọi /api/lead / gắn UTM / chuyển sang /cam-on. Ở đây chỉ
             còn 2 việc phối hợp với popup:
             1. HUỶ auto-close ngay khi khách chạm vào form — trước đây popup tự đóng sau
                popup_seconds giây; với form 2 bước thì khách đang gõ dở bước 2 sẽ bị đóng
                mất form giữa chừng.
             2. Đánh dấu lead_submitted để lần sau không hiện lại popup nữa. */
          var epForm = ep.querySelector('form.lead-form');
          if(epForm){
            ['input','click'].forEach(function(evt){
              epForm.addEventListener(evt, function(){ if(closeTimer){ clearTimeout(closeTimer); closeTimer=null; } });
            });
            epForm.addEventListener('submit', function(){
              try{ localStorage.setItem('lead_submitted','1'); }catch(e){}
            });
          }
        }
      }

      /* === Announcement bar dismiss === */
      var annBar = document.getElementById('announcementBar');
      var closeAnn = document.getElementById('closeAnnouncement');
      if(annBar && closeAnn){
        if(sessionStorage.getItem('ann_closed')){annBar.style.display='none';}
        closeAnn.addEventListener('click',function(){annBar.style.display='none';sessionStorage.setItem('ann_closed','1');});
      }

      /* === Back to top === */
      var btt = document.querySelector('.back-to-top');
      if(btt){
        var bttVis = false;
        window.addEventListener('scroll', function(){
          var v = window.scrollY > 400;
          if(v !== bttVis){ bttVis = v; btt.classList.toggle('is-visible', v); }
        }, {passive:true});
        btt.addEventListener('click', function(){ window.scrollTo({top:0,behavior:'smooth'}); });
      }

      /* === gi-section collapsible === */
      document.querySelectorAll('.gi-section').forEach(function(section){
        if(section.id === 'faq') return;
        /* Trang văn bản (chính sách, quy định) phải đọc được trọn vẹn, không cắt cụt:
           đặt data-no-collapse trên section hoặc trên thẻ cha bao nó để bỏ qua. */
        if(section.closest('[data-no-collapse]')) return;
        var h2 = section.querySelector('h2');
        if(!h2) return;
        var siblings = [];
        var node = h2.nextElementSibling;
        while(node){ siblings.push(node); node = node.nextElementSibling; }
        if(siblings.length === 0) return;
        var wrap = document.createElement('div');
        wrap.className = 'gi-section__collapsible';
        siblings.forEach(function(s){ wrap.appendChild(s); });
        var btn = document.createElement('button');
        btn.className = 'gi-read-more-btn';
        btn.innerHTML = '… Đọc thêm ▾';
        btn.setAttribute('aria-expanded','false');
        btn.addEventListener('click', function(){
          var open = wrap.classList.toggle('is-open');
          btn.innerHTML = open ? '▴ Thu gọn' : '… Đọc thêm ▾';
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        h2.after(wrap);
        wrap.after(btn);
      });

      /* === Animated counter === */
      document.querySelectorAll('.stat-num, .gi-stat-value, [data-counter]').forEach(function(el){
        var text = el.textContent.trim();
        var match = text.match(/^([\d,.]+)(\+?)(.*)$/);
        if(!match) return;
        // 18/12/2026: "1.000+" là cách viết số nghìn kiểu Việt, trước đây bị đọc thành 1.0 → hiện "1.0+".
        // Giữ nguyên số thật trong HTML (Google đọc đúng); chỉ đếm khi khách cuộn tới.
        var raw = match[1];
        var grouped = /^\d{1,3}([.,]\d{3})+$/.test(raw);
        var decComma = !grouped && /^\d+,\d{1,2}$/.test(raw);
        var sepOut = raw.indexOf('.') > -1 ? '.' : ',';
        var decimals = grouped ? 0 : decComma ? raw.split(',')[1].length : (raw.split('.')[1] || '').length;
        var target = grouped ? parseInt(raw.replace(/[.,]/g, ''), 10) : parseFloat(decComma ? raw.replace(',', '.') : raw.replace(/,/g, ''));
        if (!isFinite(target)) return;
        var suffix = (match[2] || '') + (match[3] || '');
        var fmt = function(v){
          if (decimals) { var t = v.toFixed(decimals); return decComma ? t.replace('.', ',') : t; }
          var n = String(Math.round(v));
          return grouped ? n.replace(/\B(?=(\d{3})+(?!\d))/g, sepOut) : n;
        };
        var counted = false;
        var cobs = new IntersectionObserver(function(entries){
          if(entries[0].isIntersecting && !counted){
            counted = true; cobs.disconnect();
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            var start = performance.now();
            var duration = 1200;
            function step(now){
              var p = Math.min((now - start) / duration, 1);
              var ease = 1 - Math.pow(1 - p, 3);
              el.textContent = p < 1 ? fmt(ease * target) + suffix : text;
              if(p < 1) requestAnimationFrame(step);
            }
            el.textContent = fmt(0) + suffix;
            requestAnimationFrame(step);
          }
        }, { threshold: 0.3 });
        cobs.observe(el);
      });
    })();
