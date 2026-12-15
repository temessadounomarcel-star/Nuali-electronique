package com.nuali.service;

import com.nuali.dto.AccountDtos.*;
import com.nuali.dto.CatalogDtos.ProductCard;
import com.nuali.entity.*;
import com.nuali.exception.BusinessException;
import com.nuali.exception.NotFoundException;
import com.nuali.mapper.ProductCardAssembler;
import com.nuali.repository.*;
import com.nuali.util.Textes;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Espace client : adresses et liste de favoris. */
@Service
@RequiredArgsConstructor
@Transactional
public class AccountService {
    private static final int MAX_ADRESSES = 10;
    private static final int MAX_FAVORIS = 200;

    private final AddressRepository addressRepository;
    private final DeliveryZoneRepository zoneRepository;
    private final UserRepository userRepository;
    private final FavoriteRepository favoriteRepository;
    private final ProductRepository productRepository;
    private final ProductCardAssembler cartes;

    // ------------------------------------------------------------------ Adresses

    @Transactional(readOnly = true)
    public List<AddressDto> adresses(Long userId) {
        return addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(userId).stream().map(AccountService::dto).toList();
    }

    public AddressDto creerAdresse(Long userId, AddressRequest r) {
        long nombre = addressRepository.countByUserId(userId);
        if (nombre >= MAX_ADRESSES) {
            throw new BusinessException("TROP_D_ADRESSES", "Vous pouvez enregistrer " + MAX_ADRESSES + " adresses au maximum.");
        }
        Address a = new Address();
        a.setUser(userRepository.getReferenceById(userId));
        remplir(a, r);
        boolean parDefaut = r.isDefault() || nombre == 0;
        if (parDefaut) {
            addressRepository.retirerParDefaut(userId);
        }
        a.setDefaultAddress(parDefaut);
        return dto(addressRepository.save(a));
    }

    public AddressDto modifierAdresse(Long userId, Long id, AddressRequest r) {
        Address a = adresse(userId, id);
        remplir(a, r);
        if (r.isDefault() && !a.isDefaultAddress()) {
            addressRepository.retirerParDefaut(userId);
            a.setDefaultAddress(true);
        }
        return dto(a);
    }

    public void supprimerAdresse(Long userId, Long id) {
        Address a = adresse(userId, id);
        boolean etaitParDefaut = a.isDefaultAddress();
        addressRepository.delete(a);
        addressRepository.flush();
        if (etaitParDefaut) {
            addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(userId).stream().findFirst()
                    .ifPresent(x -> x.setDefaultAddress(true));
        }
    }

    public AddressDto parDefaut(Long userId, Long id) {
        Address a = adresse(userId, id);
        addressRepository.retirerParDefaut(userId);
        addressRepository.flush();
        Address recharge = adresse(userId, id);
        recharge.setDefaultAddress(true);
        return dto(recharge);
    }

    private Address adresse(Long userId, Long id) {
        return addressRepository.findByIdAndUserId(id, userId).orElseThrow(() -> new NotFoundException("Adresse introuvable."));
    }

    private void remplir(Address a, AddressRequest r) {
        a.setLabel(Textes.nettoyer(r.label()));
        a.setRecipientName(Textes.nettoyer(r.recipientName()));
        a.setPhone(Textes.telephone(r.phone()));
        a.setLine1(Textes.nettoyer(r.line1()));
        a.setLine2(Textes.nettoyer(r.line2()));
        a.setCity(Textes.nettoyer(r.city()));
        a.setZone(r.zoneId() == null ? null : zoneRepository.findById(r.zoneId())
                .orElseThrow(() -> new BusinessException("ZONE_INVALIDE", "Mode de livraison inconnu.")));
    }

    static AddressDto dto(Address a) {
        return new AddressDto(a.getId(), a.getLabel(), a.getRecipientName(), a.getPhone(), a.getLine1(), a.getLine2(),
                a.getCity(), a.getZone() == null ? null : a.getZone().getId(), a.getZone() == null ? null : a.getZone().getName(),
                a.isDefaultAddress());
    }

    // ------------------------------------------------------------------ Favoris

    @Transactional(readOnly = true)
    public List<ProductCard> favoris(Long userId) {
        return cartes.cartes(favoriteRepository.parClient(userId).stream().map(Favorite::getProduct).toList());
    }

    @Transactional(readOnly = true)
    public List<Long> idsFavoris(Long userId) {
        return favoriteRepository.idsProduits(userId);
    }

    public void ajouterFavori(Long userId, Long productId) {
        Favorite.Id id = new Favorite.Id(userId, productId);
        if (favoriteRepository.existsById(id)) {
            return;
        }
        if (favoriteRepository.idsProduits(userId).size() >= MAX_FAVORIS) {
            throw new BusinessException("TROP_DE_FAVORIS", "Votre liste de favoris est pleine.");
        }
        Product p = productRepository.findById(productId).filter(Product::isActive)
                .orElseThrow(() -> new NotFoundException("Produit introuvable."));
        favoriteRepository.save(new Favorite(userId, p));
    }

    public void retirerFavori(Long userId, Long productId) {
        favoriteRepository.deleteById(new Favorite.Id(userId, productId));
    }
}
