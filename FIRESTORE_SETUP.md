# MEA Firestore rules deployment

The MEA owner dashboard now reads customer orders across the `customers/{uid}/orders` subcollections and updates fulfilment status. GitHub Pages cannot deploy Firebase security rules automatically.

1. Open the Firebase project **mea-store-bymoshim** in Firebase Console.
2. Go to **Firestore Database → Rules**.
3. Review and publish the rules in `firestore.rules` from this repository.
4. Confirm the owner account `meabymoshim@gmail.com` has a verified email in Firebase Authentication.
5. Test a customer COD order, then sign in to `manage.html` and refresh the Orders tab.

These rules keep customer order reads scoped to the signed-in customer, allow the verified MEA owner to read and update orders, permit public catalogue reads, and restrict catalogue writes to the verified owner.

## Payments

The current checkout remains Cash on Delivery. Online payments are not enabled until MEA supplies a payment-provider account and server-side verification/webhook configuration. Do not collect card details directly in this static site.
