// Header scroll effect
const header = document.getElementById('header');
if (header) {
    let ticking = false;
    const updateHeader = () => {
        const currentScroll = window.pageYOffset;
        if (currentScroll > 100) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        ticking = false;
    };
    
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateHeader);
            ticking = true;
        }
    }, { passive: true });
}

// Détection du fond pour changer la couleur du logo
function checkBackgroundColor() {
    const headerElement = document.getElementById('header');
    if (!headerElement) return;
    
    const headerRect = headerElement.getBoundingClientRect();
    const headerCenterY = headerRect.top + (headerRect.height / 2);
    const headerBottom = headerRect.bottom;
    const headerTop = headerRect.top;
    
    let isDarkBackground = false;
    let maxOpacity = 0;
    
    const allSections = document.querySelectorAll('section');
    let currentSection = null;
    let nearbySections = [];
    
    allSections.forEach(section => {
        const sectionRect = section.getBoundingClientRect();
        
        if (headerCenterY >= sectionRect.top && headerCenterY <= sectionRect.bottom) {
            currentSection = section;
            nearbySections.push({ section, rect: sectionRect, distance: 0 });
        } else if (headerTop <= sectionRect.bottom && headerBottom >= sectionRect.top) {
            const distance = Math.min(
                Math.abs(headerCenterY - sectionRect.top),
                Math.abs(headerCenterY - sectionRect.bottom)
            );
            if (distance < 200) {
                nearbySections.push({ section, rect: sectionRect, distance });
            }
        }
    });
    
    nearbySections.sort((a, b) => a.distance - b.distance);
    const sectionsToCheck = currentSection ? [currentSection, ...nearbySections.map(s => s.section)] : nearbySections.map(s => s.section);
    
    sectionsToCheck.forEach(section => {
        const sectionRect = section.getBoundingClientRect();
        const isTextSection = section.classList.contains('art-text-section') || 
                             section.classList.contains('immo-text-section') || 
                             section.classList.contains('affaire-text-section');
        const isAnimationSection = section.classList.contains('domaines-immersifs');
        
        if (isTextSection) {
            const textOverlay = section.querySelector('.art-text-background-overlay');
            if (textOverlay) {
                const overlayRect = textOverlay.getBoundingClientRect();
                const overlayOpacity = parseFloat(window.getComputedStyle(textOverlay).opacity) || 0;
                const isInOverlay = headerCenterY >= overlayRect.top && headerCenterY <= overlayRect.bottom;
                const isNearOverlay = headerCenterY >= overlayRect.top - 100 && headerCenterY <= overlayRect.bottom + 100;
                
                if (isInOverlay || isNearOverlay) {
                    if (overlayOpacity > 0.15) {
                        isDarkBackground = true;
                        maxOpacity = Math.max(maxOpacity, overlayOpacity);
                    } else if (overlayOpacity <= 0.15) {
                        isDarkBackground = false;
                    }
                }
            } else {
                if (headerCenterY >= sectionRect.top && headerCenterY <= sectionRect.bottom) {
                    isDarkBackground = false;
                }
            }
        } else if (isAnimationSection) {
            const animationOverlay = section.querySelector('.art-background-overlay');
            if (animationOverlay) {
                const overlayRect = animationOverlay.getBoundingClientRect();
                const overlayOpacity = parseFloat(window.getComputedStyle(animationOverlay).opacity) || 0;
                const isInOverlay = headerCenterY >= overlayRect.top && headerCenterY <= overlayRect.bottom;
                const isNearOverlay = headerCenterY >= overlayRect.top - 100 && headerCenterY <= overlayRect.bottom + 100;
                
                if ((isInOverlay || isNearOverlay) && overlayOpacity > 0.15) {
                    isDarkBackground = true;
                    maxOpacity = Math.max(maxOpacity, overlayOpacity);
                }
            }
        } else {
            const sectionStyles = window.getComputedStyle(section);
            const bgColor = sectionStyles.backgroundColor;
            
            if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent') {
                const rgbMatch = bgColor.match(/\d+/g);
                if (rgbMatch && rgbMatch.length >= 3) {
                    const r = parseInt(rgbMatch[0]);
                    const g = parseInt(rgbMatch[1]);
                    const b = parseInt(rgbMatch[2]);
                    const avg = (r + g + b) / 3;
                    
                    if (avg < 50 && headerCenterY >= sectionRect.top && headerCenterY <= sectionRect.bottom) {
                        isDarkBackground = true;
                        maxOpacity = Math.max(maxOpacity, 1);
                    }
                }
            }
        }
    });
    
    const allOverlays = document.querySelectorAll('.art-background-overlay, .art-text-background-overlay');
    allOverlays.forEach(overlay => {
        const overlayRect = overlay.getBoundingClientRect();
        const overlayOpacity = parseFloat(window.getComputedStyle(overlay).opacity) || 0;
        const isInOverlay = headerCenterY >= overlayRect.top && headerCenterY <= overlayRect.bottom;
        const isNearOverlay = headerCenterY >= overlayRect.top - 150 && headerCenterY <= overlayRect.bottom + 150;
        
        if ((isInOverlay || isNearOverlay) && overlayOpacity > 0.15) {
            if (overlayOpacity > maxOpacity) {
                maxOpacity = overlayOpacity;
                isDarkBackground = true;
            }
        }
    });
    
    if (isDarkBackground && maxOpacity > 0.15) {
        headerElement.classList.add('header-dark');
    } else {
        headerElement.classList.remove('header-dark');
    }
}

let overlayObserver;
function initOverlayObserver() {
    if (overlayObserver) overlayObserver.disconnect();
    
    overlayObserver = new MutationObserver(() => {
        checkBackgroundColor();
    });
    
    document.querySelectorAll('.art-background-overlay, .art-text-background-overlay').forEach(overlay => {
        overlayObserver.observe(overlay, {
            attributes: true,
            attributeFilter: ['style']
        });
    });
}

// Debounce pour les événements scroll
let scrollTimeout;
const debouncedCheckBackground = () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(checkBackgroundColor, 16); // ~60fps
};

window.addEventListener('scroll', debouncedCheckBackground, { passive: true });

// Optimisation: debounce pour resize
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(checkBackgroundColor, 150);
}, { passive: true });

function initHeaderColorDetection() {
    setTimeout(() => {
        initOverlayObserver();
        checkBackgroundColor();
    }, 500);
    
    if (typeof gsap !== 'undefined') {
        gsap.ticker.add(checkBackgroundColor);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeaderColorDetection);
} else {
    initHeaderColorDetection();
}

// Logo click - scroll to top
const logoHome = document.getElementById('logoHome');
if (logoHome) {
    logoHome.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// Intersection Observer pour animations
const mainCards = document.querySelectorAll('.mentions-card');
if (mainCards.length > 0) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    mainCards.forEach(card => {
        observer.observe(card);
    });
}

// Animations de domaines immersifs
function initDomainAnimation(config) {
    const { sectionId, itemSelector, wordClass, textSectionSelector } = config;
    const section = document.querySelector(sectionId);
    if (!section) return;

    const items = gsap.utils.toArray(itemSelector);
    const wordElement = section.querySelector(wordClass ? `.${wordClass}` : '.domaines-word-art');
    const introText = section.querySelector('.domaines-intro-text');

    if (items.length === 0) return;

    const cols = 3;
        const rows = 2;
        const itemWidth = 300;
        const itemHeight = 450;
    const gapX = 120;
        const gapY = 50;
        const gridWidth = (cols * itemWidth) + ((cols - 1) * gapX);
        const gridHeight = (rows * itemHeight) + ((rows - 1) * gapY);

        if (introText) {
            gsap.set(introText, { opacity: 1, y: 0 });
        }
    if (wordElement) {
        gsap.set(wordElement, { opacity: 0, scale: 0.8 });
        }

    items.forEach((item, index) => {
            const col = (index % cols) + 1;
            const row = Math.floor(index / cols) + 1;
            const xTarget = (col - 1) * (itemWidth + gapX) - (gridWidth / 2) + (itemWidth / 2);
            const yTarget = (row - 1) * (itemHeight + gapY) - (gridHeight / 2) + (itemHeight / 2) - 80;
        const isDownward = col % 2 === 1;
            const offsetY = isDownward ? -700 : 700;

            gsap.set(item, {
                x: xTarget,
                y: yTarget + offsetY,
                z: isDownward ? 350 : -350,
                rotationX: row === 1 ? 10 : -10,
                rotationY: isDownward ? 20 : -20,
                scale: 0.3,
                opacity: 0,
                filter: "blur(10px)"
            });
        });

        const tl = gsap.timeline({
            scrollTrigger: {
            trigger: sectionId,
                start: "top top",
                end: "+=130%",
                scrub: 1.0,
                pin: true,
                pinSpacing: false,
                anticipatePin: 1,
                invalidateOnRefresh: true
            }
        });

    const overlay = section.querySelector('.art-background-overlay');
    if (overlay) {
        tl.to(overlay, {
                opacity: 1,
                ease: "power2.inOut",
                duration: 2.0
            }, 0);
        }

        const introGray = introText ? introText.querySelector('.intro-gray') : null;
        const introBlack = introText ? introText.querySelector('.intro-black') : null;
        
        if (introGray && introBlack) {
            tl.to(introGray, {
                color: "rgba(255, 255, 255, 0.7)",
                ease: "power2.inOut",
                duration: 2.0
            }, 0);
            
            tl.to(introBlack, {
                color: "#ffffff",
                ease: "power2.inOut",
                duration: 2.0
            }, 0);
        }

        if (introText) {
            tl.to(introText, {
                opacity: 1,
                y: 0,
                ease: "power2.out",
                duration: 0.1
            }, 0)
            .to(introText, {
                opacity: 0,
                y: -10,
                ease: "power1.out",
                duration: 1.2
            }, 2.8);
        }

    if (wordElement) {
        tl.to(wordElement, {
                opacity: 0.18,
                scale: 1,
                ease: "power2.out",
                duration: 0.7
            }, 1.1)
        .to(wordElement, {
                opacity: 0,
                scale: 0.85,
                ease: "power2.in",
                duration: 0.5
            }, ">-0.3");
        }

    items.forEach((item, index) => {
            const col = (index % cols) + 1;
            const row = Math.floor(index / cols) + 1;
            const xTarget = (col - 1) * (itemWidth + gapX) - (gridWidth / 2) + (itemWidth / 2);
            const yTarget = (row - 1) * (itemHeight + gapY) - (gridHeight / 2) + (itemHeight / 2) - 80;
            const entryDelay = 1.8 + (row - 1) * 0.15 + (col - 1) * 0.08;

            tl.to(item, {
                x: xTarget,
                y: yTarget,
                z: 0,
                rotationX: 0,
                rotationY: 0,
                scale: 1,
                opacity: 1,
                filter: "blur(0px)",
                ease: "power2.out",
            duration: 1.0
            }, entryDelay);
        });

        const maxEntryDelay = 1.3 + (rows - 1) * 0.15 + (cols - 1) * 0.08;
        const centerPause = maxEntryDelay + 1.0 + 0.6;

    const itemsData = items.map((item, index) => {
            const col = (index % cols) + 1;
            const row = Math.floor(index / cols) + 1;
            const xTarget = (col - 1) * (itemWidth + gapX) - (gridWidth / 2) + (itemWidth / 2);
            const yTarget = (row - 1) * (itemHeight + gapY) - (gridHeight / 2) + (itemHeight / 2) - 80;
        const isDownward = col % 2 === 1;
            const offsetY = isDownward ? -700 : 700;
            const entryDelay = 1.8 + (row - 1) * 0.15 + (col - 1) * 0.08;

            return { item, xTarget, yTarget, isDownward, offsetY, entryDelay, row };
        });

        const sortedItems = [...itemsData].sort((a, b) => b.entryDelay - a.entryDelay);

        sortedItems.forEach((itemData, sortedIndex) => {
            const exitDelay = centerPause + (sortedIndex * 0.1);

            tl.to(itemData.item, {
                x: itemData.xTarget,
                y: itemData.yTarget - itemData.offsetY,
                z: itemData.isDownward ? -350 : 350,
                rotationX: itemData.row === 1 ? -10 : 10,
                rotationY: itemData.isDownward ? -20 : 20,
                scale: 0.3,
                opacity: 0,
                filter: "blur(10px)",
                ease: "power2.in",
            duration: 1.0
            }, exitDelay);
        });

        const animationEnd = centerPause + ((sortedItems.length - 1) * 0.1) + 1.0;
    const nextSection = document.querySelector(textSectionSelector);
    
        if (nextSection) {
            gsap.set(nextSection, { 
                opacity: 0, 
                visibility: 'hidden',
                y: 30,
                scale: 0.98
            });
            
            const textOverlay = nextSection.querySelector('.art-text-background-overlay');
            if (textOverlay) {
                gsap.set(textOverlay, { opacity: 1 });
            }
            
            const textElements = nextSection.querySelectorAll('.presentation-intro-text, .presentation-intro-text .text-bold, .presentation-intro-text .text-gray');
            if (textElements.length > 0) {
                textElements.forEach(el => {
                    gsap.set(el, { color: '#ffffff' });
                });
            }
            
        const transitionStart = animationEnd + 0.1;
            
            if (textOverlay) {
            tl.to(textOverlay, {
                    opacity: 0,
                    ease: "power1.inOut",
                    duration: 3.5
            }, transitionStart);
            }
            
            if (textElements.length > 0) {
                textElements.forEach(el => {
                    let targetColor;
                    if (el.classList.contains('text-bold')) {
                        targetColor = 'rgba(20, 25, 35, 0.95)';
                    } else if (el.classList.contains('text-gray')) {
                        targetColor = 'rgba(20, 25, 35, 0.5)';
                    } else {
                        targetColor = 'rgba(20, 25, 35, 0.95)';
                    }
                tl.to(el, {
                        color: targetColor,
                        ease: "power1.inOut",
                        duration: 3.5
                }, transitionStart);
            });
        }
        
        tl.to(nextSection, {
                opacity: 1,
                visibility: 'visible',
                y: 0,
                scale: 1,
                ease: "power1.out",
                duration: 1.6
        }, transitionStart + 0.2);
            
        tl.to(nextSection, {
                backgroundColor: '#ffffff',
                ease: "power1.inOut",
                duration: 0.1
        }, transitionStart + 3.5);
        }
}

// Animations GSAP ScrollTrigger
if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    window.addEventListener("load", () => {
        initDomainAnimation({
            sectionId: "#domaines-immersifs-art",
            itemSelector: "#domaines-immersifs-art .art-item",
            wordClass: null,
            textSectionSelector: ".art-text-section"
        });

        initDomainAnimation({
            sectionId: "#domaines-immersifs-immo",
            itemSelector: "#domaines-immersifs-immo .immo-item",
            wordClass: "immo-word",
            textSectionSelector: ".immo-text-section"
        });

        initDomainAnimation({
            sectionId: "#domaines-immersifs-affaire",
            itemSelector: "#domaines-immersifs-affaire .affaire-item",
            wordClass: "affaire-word",
            textSectionSelector: ".affaire-text-section"
        });
    });
}

// Animation de la flèche
const methodeSection = document.querySelector('.methode-section');
if (methodeSection) {
    const timelineArrow = methodeSection.querySelector('.timeline-arrow');
    const timeline = methodeSection.querySelector('.methode-timeline');
    const timelineLine = methodeSection.querySelector('.timeline-line');
    const timelineSteps = methodeSection.querySelectorAll('.timeline-step');
    const timelinePoints = methodeSection.querySelectorAll('.timeline-point');

    if (timelineArrow && timeline && timelineLine) {
        const arrowOffset = 28;
        
        const calculatePositions = () => {
            const timelineRect = timeline.getBoundingClientRect();
            const timelineTop = timelineRect.top + window.scrollY;
            const timelineHeight = timeline.offsetHeight;
            
            const stepPositions = [];
            timelineSteps.forEach((step, index) => {
                const stepRect = step.getBoundingClientRect();
                const stepTop = stepRect.top + window.scrollY - timelineTop;
                const stepHeight = step.offsetHeight;
                const stepCenter = stepTop + (stepHeight / 2);
                stepPositions.push({
                    step: step,
                    point: timelinePoints[index],
                    center: stepCenter,
                    wasActive: false,
                    wasCompleted: false
                });
            });
            
            return { timelineHeight, arrowOffset, stepPositions };
        };
        
        let positions = calculatePositions();
        
        const pointAnimations = [];
        const stepAnimations = [];
        
        positions.stepPositions.forEach((item) => {
            if (item.point) {
                pointAnimations.push({
                    point: item.point,
                    scale: gsap.to(item.point, { scale: 1, duration: 0.3, ease: "power2.out", paused: true }),
                    color: gsap.to(item.point, { backgroundColor: "#ffffff", borderColor: "#dc3545", duration: 0.3, ease: "power2.out", paused: true })
                });
            }
            if (item.step) {
                stepAnimations.push({
                    step: item.step,
                    transform: gsap.to(item.step, { x: 0, duration: 0.4, ease: "power2.out", paused: true }),
                    brightness: gsap.to(item.step.querySelector('.timeline-content'), { filter: "brightness(1)", duration: 0.4, ease: "power2.out", paused: true })
                });
                }
        });
        
        const arrowAnimation = gsap.to(timelineArrow, {
            top: positions.timelineHeight - arrowOffset,
            duration: 1,
            ease: "none",
            paused: true
        });
        
        ScrollTrigger.create({
            trigger: methodeSection,
            start: "top 60%",
            end: "bottom 20%",
            scrub: 2.5,
            onUpdate: (self) => {
                const progress = self.progress;
                const maxTop = positions.timelineHeight - arrowOffset;
                const newTop = progress * maxTop;
                
                gsap.set(timelineArrow, {
                    top: newTop + "px",
                    transform: "translateX(-50%) translateY(-28px)"
                });

                positions.stepPositions.forEach((item, index) => {
                    const { step, point, center } = item;
                    
                    if (point && step) {
                        const distance = Math.abs(newTop - center + arrowOffset);
                        const isNear = distance < 80;
                        const isPassed = newTop >= center - arrowOffset;

                        const pointAnim = pointAnimations[index];
                        if (pointAnim && isNear && !item.wasActive) {
                            item.wasActive = true;
                            gsap.to(point, {
                                scale: 1.3,
                                boxShadow: "0 0 0 8px rgba(220, 53, 69, 0.2)",
                                duration: 0.3,
                                ease: "power2.out"
                            });
                        } else if (pointAnim && !isNear && item.wasActive) {
                            item.wasActive = false;
                            gsap.to(point, {
                                scale: 1,
                                boxShadow: "0 0 0 4px rgba(255, 255, 255, 0.8)",
                                duration: 0.3,
                                ease: "power2.out"
                            });
                        }
                        
                        if (isPassed && !item.wasCompleted) {
                            item.wasCompleted = true;
                            gsap.to(point, {
                                backgroundColor: "#28a745",
                                borderColor: "#28a745",
                                scale: 1.1,
                                duration: 0.4,
                                ease: "power2.out"
                            });
                            
                            const stepAnim = stepAnimations[index];
                            if (stepAnim) {
                                const isEven = index % 2 === 1;
                                gsap.to(step, {
                                    x: isEven ? -12 : 12,
                                    duration: 0.5,
                                    ease: "power2.out"
                                });
                                
                                const content = step.querySelector('.timeline-content');
                                if (content) {
                                    gsap.to(content, {
                                        filter: "brightness(1.15)",
                                        duration: 0.5,
                                        ease: "power2.out"
                                    });
                                    
                                    const title = step.querySelector('.step-title');
                                    if (title) {
                                        gsap.to(title, {
                                            color: "rgba(20, 25, 35, 1)",
                                            fontWeight: 600,
                                            duration: 0.5,
                                            ease: "power2.out"
                                        });
                                    }
                                }
                            }
                        } else if (!isPassed && item.wasCompleted) {
                            item.wasCompleted = false;
                            gsap.to(point, {
                                backgroundColor: "#ffffff",
                                borderColor: "#dc3545",
                                scale: 1,
                                duration: 0.4,
                                ease: "power2.out"
                            });
                            
                            const stepAnim = stepAnimations[index];
                            if (stepAnim) {
                                gsap.to(step, {
                                    x: 0,
                                    duration: 0.5,
                                    ease: "power2.out"
                                });
                                
                                const content = step.querySelector('.timeline-content');
                                if (content) {
                                    gsap.to(content, {
                                        filter: "brightness(1)",
                                        duration: 0.5,
                                        ease: "power2.out"
                                    });
                                    
                                    const title = step.querySelector('.step-title');
                                    if (title) {
                                        gsap.to(title, {
                                            color: "rgba(20, 25, 35, 0.85)",
                                            fontWeight: 400,
                                            duration: 0.5,
                                            ease: "power2.out"
                                        });
                                    }
                                }
                            }
                        }
            }
        });
            },
            invalidateOnRefresh: true,
            refreshPriority: -1
        });
        
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                positions = calculatePositions();
                ScrollTrigger.refresh();
            }, 150);
        }, { passive: true });
    }
}

// Boutons de domaine
const domainPills = document.querySelectorAll('.pill[data-domain]');
domainPills.forEach(pill => {
    pill.addEventListener('click', () => {
        if (pill.classList.contains('is-active')) {
            pill.classList.remove('is-active');
        } else {
            pill.classList.add('is-active');
}
    });
});

// Formulaire de contact
const contactForm = document.getElementById('contactForm');

if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Vérification honeypot
        const honeypot = contactForm.querySelector('input[name="website"]');
        if (honeypot && honeypot.value) {
            // Bot détecté, ignorer silencieusement
            return;
        }
        
        const submitButton = contactForm.querySelector('button[type="submit"]');
        const originalText = submitButton.textContent;
        
        // Désactiver le bouton
        submitButton.disabled = true;
        submitButton.textContent = 'Envoi en cours...';
        
        try {
            // Récupérer les domaines sélectionnés
            const activePills = contactForm.querySelectorAll('.pill.is-active');
            const domaines = Array.from(activePills).map(pill => pill.getAttribute('data-domain'));
            
            // Préparer les données
            const formData = {
                'nom-complet': contactForm.querySelector('[name="nom-complet"]').value,
                email: contactForm.querySelector('[name="email"]').value,
                telephone: contactForm.querySelector('[name="telephone"]').value || '',
                projet: contactForm.querySelector('[name="projet"]').value
            };
            
            // Ajouter les domaines si présents
            if (domaines.length > 0) {
                formData.domaines = domaines.join(',');
            }
            
            // Envoyer à l'API
            const response = await fetch('/api/leads', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                // Succès
                submitButton.textContent = 'Message envoyé ✓';
                submitButton.style.background = '#28a745';
                
                // Réinitialiser le formulaire après 3 secondes
                setTimeout(() => {
                    contactForm.reset();
                    domainPills.forEach(p => p.classList.remove('is-active'));
                    submitButton.textContent = originalText;
                    submitButton.disabled = false;
                    submitButton.style.background = '#111';
                }, 3000);
            } else {
                // Erreur
                throw new Error(data.message || 'Erreur lors de l\'envoi');
            }
        } catch (error) {
            console.error('Erreur envoi formulaire:', error);
            submitButton.textContent = 'Erreur, réessayez';
            submitButton.style.background = '#dc3545';
            
            setTimeout(() => {
                submitButton.textContent = originalText;
                submitButton.disabled = false;
                submitButton.style.background = '#111';
            }, 3000);
        }
    });
}
