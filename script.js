document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // 1. MOBILE MENU TOGGLE
    // ==========================================================================
    const menuToggle = document.getElementById('menu-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            const isOpen = navMenu.classList.contains('open');
            navMenu.classList.toggle('open');
            menuToggle.classList.toggle('open');
            menuToggle.setAttribute('aria-expanded', !isOpen);
            menuToggle.setAttribute('aria-label', isOpen ? 'Ouvrir le menu' : 'Fermer le menu');
        });

        // Close menu when clicking on nav links
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('open');
                menuToggle.classList.remove('open');
                menuToggle.setAttribute('aria-expanded', 'false');
                menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
            });
        });
    }

    // Active link highlighting on scroll
    const sections = document.querySelectorAll('section');
    window.addEventListener('scroll', () => {
        let currentSectionId = '';
        const scrollPosition = window.scrollY + 100;

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                currentSectionId = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${currentSectionId}`) {
                link.classList.add('active');
            }
        });
    });

    // ==========================================================================
    // 2. TIMELINE FILTER & EXPAND LOGIC
    // ==========================================================================
    const filterButtons = document.querySelectorAll('.filter-btn');
    const timelineItems = document.querySelectorAll('.timeline-item');
    const toggleExpBtn = document.getElementById('toggle-experiences-btn');
    const olderExpWrapper = document.getElementById('older-experiences');

    // Experience Collapse/Expand toggle
    let isOlderExpanded = false;
    if (toggleExpBtn && olderExpWrapper) {
        toggleExpBtn.addEventListener('click', () => {
            isOlderExpanded = !isOlderExpanded;
            olderExpWrapper.classList.toggle('expanded', isOlderExpanded);
            
            const btnText = toggleExpBtn.querySelector('span');
            if (btnText) {
                btnText.textContent = isOlderExpanded 
                    ? 'Masquer les expériences précédentes' 
                    : 'Voir les expériences précédentes';
            }
        });
    }

    // Timeline Filtering
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const filter = button.getAttribute('data-filter');

            // Set active button style
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            // Apply filter to timeline items
            timelineItems.forEach(item => {
                const categories = item.getAttribute('data-categories').split(' ');
                
                if (filter === 'all' || categories.includes(filter)) {
                    item.classList.remove('filtered-out');
                } else {
                    item.classList.add('filtered-out');
                }
            });

            // UX detail: If a filter other than "all" is selected, auto-expand older experiences
            // so the visitor sees all relevant experiences without having to click the "show more" button.
            if (filter !== 'all') {
                if (olderExpWrapper && !olderExpWrapper.classList.contains('expanded')) {
                    olderExpWrapper.classList.add('expanded');
                    const btnText = toggleExpBtn ? toggleExpBtn.querySelector('span') : null;
                    if (btnText) btnText.textContent = 'Masquer les expériences précédentes';
                    isOlderExpanded = true;
                }
                // Hide show-more button since we auto-expanded and are showing filtered items
                if (toggleExpBtn) toggleExpBtn.style.display = 'none';
            } else {
                // If reset to "all", restore the initial collapsed state of older experiences
                if (olderExpWrapper) {
                    olderExpWrapper.classList.toggle('expanded', isOlderExpanded);
                }
                if (toggleExpBtn) {
                    toggleExpBtn.style.display = 'inline-flex';
                    const btnText = toggleExpBtn.querySelector('span');
                    if (btnText) {
                        btnText.textContent = isOlderExpanded 
                            ? 'Masquer les expériences précédentes' 
                            : 'Voir les expériences précédentes';
                    }
                }
            }
        });
    });

    // ==========================================================================
    // 3. CONTACT FORM SUBMISSION (AJAX to Serverless function)
    // ==========================================================================
    const contactForm = document.getElementById('contact-form');
    const submitBtn = document.getElementById('submit-btn');
    const formFeedback = document.getElementById('form-feedback');

    if (contactForm && submitBtn && formFeedback) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Set loading state
            submitBtn.classList.add('loading');
            submitBtn.disabled = true;
            formFeedback.className = 'form-feedback';
            formFeedback.style.display = 'none';

            // Gather form data
            const formData = {
                name: document.getElementById('name').value.trim(),
                email: document.getElementById('email').value.trim(),
                subject: document.getElementById('subject').value.trim(),
                message: document.getElementById('message').value.trim()
            };

            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                const result = await response.json();

                if (response.ok && result.success) {
                    // Success callback
                    formFeedback.textContent = 'Votre message a bien été envoyé ! Chrystopher vous répondra dans les meilleurs délais.';
                    formFeedback.classList.add('success');
                    contactForm.reset();
                } else {
                    // Server-side error validation callback
                    formFeedback.textContent = result.error || "Une erreur est survenue lors de l'envoi. Veuillez réessayer.";
                    formFeedback.classList.add('error');
                }
            } catch (err) {
                // Network error callback
                console.error('Contact form submission error:', err);
                formFeedback.textContent = "Impossible de joindre le serveur. Vérifiez votre connexion internet.";
                formFeedback.classList.add('error');
            } finally {
                // Restore submit button state
                submitBtn.classList.remove('loading');
                submitBtn.disabled = false;
                formFeedback.style.display = 'block';
            }
        });
    }



    // ==========================================================================
    // 5. ANIMATIONS FALLBACK (INTERSECTION OBSERVER FOR FIREFOX)
    // ==========================================================================
    if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) {
        // Fallback for browsers that do not support scroll-driven animations natively
        const styleEl = document.createElement('style');
        styleEl.textContent = `
            .card-animated {
                opacity: 0;
                transform: translateY(30px);
                transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1), transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);
            }
            .card-animated.revealed {
                opacity: 1;
                transform: translateY(0);
            }
        `;
        document.head.appendChild(styleEl);

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    // Stop observing once animated
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        document.querySelectorAll('.card-animated').forEach(card => {
            observer.observe(card);
        });
    }
});
